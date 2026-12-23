import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getDownloadURL, ref as storageRef, uploadBytes } from 'firebase/storage';
import { AccentCode, AudioStorageMode, DeckType, VocabDeck, VocabItem } from '../data/flyersDecks';
import { db, handleFirestoreError, isAdminEmail, OperationType, storage } from '../firebase';
import { getCachedAudioBlob, setCachedAudioBlob } from '../utils/audioCache';

// Validation constraints synchronized verbatim with firebase-blueprint.json & firestore.rules
export const DECK_ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;
export const MAX_DECK_ID_LEN = 128;
export const MAX_DECK_TITLE_LEN = 200;
export const MAX_DECK_SUBTITLE_LEN = 300;
export const MAX_DECK_GRADE_LEN = 60;
export const MAX_DECK_ITEMS = 500;

export const STUDENT_USERNAME_PATTERN = /^[a-z0-9_\-]+$/;
export const MAX_STUDENT_USERNAME_LEN = 64;
export const MAX_STUDENT_DISPLAY_NAME_LEN = 120;
export const MAX_CLASS_NAME_LEN = 120;
export const MAX_CLASS_DESC_LEN = 300;

export type TrackedMode =
  | 'typing'
  | 'dictation'
  | 'cloze'
  | 'scramble'
  | 'choice'
  | 'flashcards'
  | 'wordbank'
  | 'video'
  | 'game';

export interface UserProgressPayload {
  masteryMap: Record<string, boolean>;
  bestScores: Record<string, number>;
  hiddenBuiltInIds: string[];
  direction: 'vi-to-en' | 'en-to-vi';
  autoSpeak: boolean;
}

export interface Classroom {
  id: string;
  name: string;
  description: string;
  ownerId: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface StudentMember {
  username: string;
  displayName: string;
  classId: string;
  className: string;
  active: boolean;
  ownerId: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface DeckProgressRecord {
  id: string;
  username: string;
  displayName: string;
  classId: string;
  className: string;
  ownerId: string;
  deckId: string;
  deckTitle: string;
  score: number;
  bestScore: number;
  totalItems: number;
  correctCount: number;
  wrongCount: number;
  masteredCount: number;
  completed: boolean;
  lastMode: TrackedMode;
  createdAt?: string;
  updatedAt?: string;
}

export interface LeaderboardRecordSummary {
  deckId: string;
  deckTitle: string;
  mode: TrackedMode;
  bestScore: number;
  score: number;
  totalItems: number;
  correctCount: number;
  wrongCount: number;
  masteredCount: number;
  completed: boolean;
  updatedAtIso?: string;
}

export interface ClassLeaderboardEntry {
  username: string;
  displayName: string;
  classId: string;
  className: string;
  ownerId: string;
  active: boolean;
  studyScore: number;
  gameScore: number;
  completedCount: number;
  masteredTotal: number;
  correctTotal: number;
  wrongTotal: number;
  records: Record<string, LeaderboardRecordSummary>;
  lastDeckTitle: string;
  lastMode: TrackedMode | '';
  createdAt?: string;
  updatedAt?: string;
}

function toIsoString(val: unknown): string | undefined {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string' && val) {
    return val;
  }
  return undefined;
}

function sanitizeDeckItem(
  item: VocabItem,
  index: number,
  deckId: string,
  deckType: DeckType = 'vocab'
): VocabItem | null {
  const vi = String(item.vi || '').trim().slice(0, 1000);
  const en = String(item.en || '').trim().slice(0, 1000);
  if (!en) return null;
  if (deckType === 'vocab' && !vi) return null;

  const clean: VocabItem = {
    id: String(item.id || `${deckId}-${index + 1}`).trim().slice(0, 160) || `${deckId}-${index + 1}`,
    vi,
    en,
  };

  if (Array.isArray(item.acceptedEn) && item.acceptedEn.length > 0) {
    clean.acceptedEn = item.acceptedEn
      .map((s) => String(s).trim().slice(0, 500))
      .filter(Boolean)
      .slice(0, 20);
  }
  if (typeof item.pos === 'string' && item.pos.trim()) {
    clean.pos = item.pos.trim().slice(0, 40);
  }
  if (typeof item.ipa === 'string' && item.ipa.trim()) {
    clean.ipa = item.ipa.trim().slice(0, 200);
  }
  if (typeof item.example === 'string' && item.example.trim()) {
    clean.example = item.example.trim().slice(0, 1000);
  }
  if (typeof item.exampleVi === 'string' && item.exampleVi.trim()) {
    clean.exampleVi = item.exampleVi.trim().slice(0, 1000);
  }
  if (typeof item.image === 'string' && item.image.trim()) {
    clean.image = item.image.trim().slice(0, 500);
  }
  if (typeof item.speaker === 'string' && item.speaker.trim()) {
    clean.speaker = item.speaker.trim().slice(0, 60);
  }
  if (typeof item.startSec === 'number' && Number.isFinite(item.startSec) && item.startSec >= 0) {
    clean.startSec = Math.min(3600, Math.round(item.startSec * 100) / 100);
  }
  if (typeof item.endSec === 'number' && Number.isFinite(item.endSec) && item.endSec >= 0) {
    clean.endSec = Math.min(3600, Math.round(item.endSec * 100) / 100);
  }
  if (Array.isArray(item.clozeWords) && item.clozeWords.length > 0) {
    clean.clozeWords = item.clozeWords
      .map((w) => String(w).trim().slice(0, 80))
      .filter(Boolean)
      .slice(0, 20);
  }

  return clean;
}

function docDataToDeck(id: string, data: Record<string, unknown>): VocabDeck | null {
  if (typeof data.title !== 'string' || !data.title.trim() || !Array.isArray(data.items)) {
    return null;
  }
  const rawGrade = typeof data.grade === 'string' && data.grade ? data.grade : undefined;
  const isReadAloudMarker = Boolean(rawGrade && /^Tập đọc(\s*·|$)/i.test(rawGrade.trim()));
  const deckType: DeckType =
    data.deckType === 'dictation'
      ? 'dictation'
      : data.deckType === 'readaloud' || isReadAloudMarker
      ? 'readaloud'
      : 'vocab';
  const items = data.items
    .filter((it): it is VocabItem => Boolean(it && typeof it === 'object'))
    .map((it, idx) => sanitizeDeckItem(it, idx, id, deckType))
    .filter((it): it is VocabItem => it !== null);

  if (items.length === 0) return null;

  const accent: AccentCode | undefined =
    data.accent === 'en-US' || data.accent === 'en-GB' ? data.accent : undefined;
  const audioStorageMode: AudioStorageMode | undefined =
    data.audioStorageMode === 'url' ||
    data.audioStorageMode === 'storage' ||
    data.audioStorageMode === 'chunks' ||
    data.audioStorageMode === 'none'
      ? data.audioStorageMode
      : undefined;

  return {
    id,
    title: data.title,
    subtitle:
      typeof data.subtitle === 'string' && data.subtitle
        ? data.subtitle
        : deckType === 'dictation'
        ? `Dictation · ${items.length} câu`
        : deckType === 'readaloud'
        ? `Bảng tập đọc · ${items.length} từ`
        : `Bộ từ vựng · ${items.length} từ`,
    grade: rawGrade,
    deckType,
    accent,
    audioUrl: typeof data.audioUrl === 'string' && data.audioUrl ? data.audioUrl : undefined,
    audioStorageMode,
    audioMimeType:
      typeof data.audioMimeType === 'string' && data.audioMimeType ? data.audioMimeType : undefined,
    audioDurationSec:
      typeof data.audioDurationSec === 'number' && Number.isFinite(data.audioDurationSec)
        ? data.audioDurationSec
        : undefined,
    videoUrl:
      typeof data.videoUrl === 'string' && /^(https?:\/\/|\/[^/])/i.test(data.videoUrl.trim())
        ? data.videoUrl.trim()
        : undefined,
    videoPoster:
      typeof data.videoPoster === 'string' && /^(https?:\/\/|\/[^/])/i.test(data.videoPoster.trim())
        ? data.videoPoster.trim()
        : undefined,
    isCustom: true,
    items,
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

export async function fetchSharedDeckById(deckId: string): Promise<VocabDeck | null> {
  if (!DECK_ID_PATTERN.test(deckId) || deckId.length > MAX_DECK_ID_LEN) {
    return null;
  }
  const path = `decks/${deckId}`;
  try {
    const snap = await getDoc(doc(db, 'decks', deckId));
    if (!snap.exists()) return null;
    return docDataToDeck(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function listDecksFromFirestore(user: User): Promise<VocabDeck[]> {
  if (!user.emailVerified) return [];
  const path = 'decks';
  try {
    const decksRef = collection(db, path);
    const q = isAdminEmail(user.email)
      ? query(decksRef, limit(100))
      : query(decksRef, where('ownerId', '==', user.uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => docDataToDeck(d.id, d.data() as Record<string, unknown>))
      .filter((d): d is VocabDeck => d !== null);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveDeckToFirestore(deck: VocabDeck, user: User): Promise<VocabDeck> {
  const cleanId = deck.id.trim();
  if (!DECK_ID_PATTERN.test(cleanId) || cleanId.length > MAX_DECK_ID_LEN) {
    throw new Error('ID bộ học liệu chỉ được chứa chữ, số, dấu gạch ngang hoặc gạch dưới.');
  }

  const cleanTitle = deck.title.trim().slice(0, MAX_DECK_TITLE_LEN);
  if (!cleanTitle) {
    throw new Error('Tên bộ học liệu không được để trống.');
  }

  const deckType: DeckType =
    deck.deckType === 'dictation'
      ? 'dictation'
      : deck.deckType === 'readaloud'
      ? 'readaloud'
      : 'vocab';
  // Store readaloud decks as 'vocab' in Firestore to match deployed firestore.rules
  // while marking grade with 'Tập đọc' so reloading on any device restores readaloud mode.
  const firestoreDeckType: 'vocab' | 'dictation' =
    deckType === 'dictation' ? 'dictation' : 'vocab';
  const items = deck.items
    .slice(0, MAX_DECK_ITEMS)
    .map((it, idx) => sanitizeDeckItem(it, idx, cleanId, deckType))
    .filter((it): it is VocabItem => it !== null);

  if (items.length === 0) {
    throw new Error(
      deckType === 'dictation' ? 'Cần ít nhất 1 câu hợp lệ.' : 'Cần ít nhất 1 từ vựng hợp lệ.'
    );
  }

  const cleanSubtitle = (
    deck.subtitle ||
    (deckType === 'dictation'
      ? `Dictation · ${items.length} câu`
      : deckType === 'readaloud'
      ? `Bảng tập đọc · ${items.length} từ`
      : `Bộ từ vựng · ${items.length} từ`)
  )
    .trim()
    .slice(0, MAX_DECK_SUBTITLE_LEN);
  const rawGrade = typeof deck.grade === 'string' ? deck.grade.trim() : '';
  const cleanGrade =
    deckType === 'readaloud'
      ? (rawGrade && /^Tập đọc(\s*·|$)/i.test(rawGrade)
          ? rawGrade
          : rawGrade
          ? `Tập đọc · ${rawGrade}`
          : 'Tập đọc'
        ).slice(0, MAX_DECK_GRADE_LEN)
      : rawGrade.slice(0, MAX_DECK_GRADE_LEN);
  const cleanAccent: AccentCode = deck.accent === 'en-US' ? 'en-US' : 'en-GB';
  const cleanAudioUrl =
    typeof deck.audioUrl === 'string' && /^(https?:\/\/|\/[^/])/i.test(deck.audioUrl.trim())
      ? deck.audioUrl.trim().slice(0, 1000)
      : '';
  const cleanAudioStorageMode: AudioStorageMode =
    deck.audioStorageMode === 'storage' ||
    deck.audioStorageMode === 'chunks' ||
    deck.audioStorageMode === 'url'
      ? deck.audioStorageMode
      : cleanAudioUrl
      ? 'url'
      : 'none';
  const cleanAudioMimeType =
    typeof deck.audioMimeType === 'string' ? deck.audioMimeType.trim().slice(0, 80) : '';
  const cleanAudioDurationSec =
    typeof deck.audioDurationSec === 'number' && Number.isFinite(deck.audioDurationSec) && deck.audioDurationSec >= 0
      ? Math.min(3600, Math.round(deck.audioDurationSec * 100) / 100)
      : 0;

  const path = `decks/${cleanId}`;
  const docRef = doc(db, 'decks', cleanId);

  let existsInDb = false;
  try {
    const existingSnap = await getDoc(docRef);
    existsInDb = existingSnap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const metadataFields = {
    title: cleanTitle,
    subtitle: cleanSubtitle,
    grade: cleanGrade,
    deckType: firestoreDeckType,
    accent: cleanAccent,
    audioUrl: cleanAudioUrl,
    audioStorageMode: cleanAudioStorageMode,
    audioMimeType: cleanAudioMimeType,
    audioDurationSec: cleanAudioDurationSec,
    items,
  };

  if (existsInDb) {
    try {
      await updateDoc(docRef, {
        ...metadataFields,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    try {
      await setDoc(docRef, {
        id: cleanId,
        ...metadataFields,
        isCustom: true,
        ownerId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  const nowIso = new Date().toISOString();
  return {
    id: cleanId,
    title: cleanTitle,
    subtitle: cleanSubtitle,
    grade: cleanGrade || undefined,
    deckType,
    accent: cleanAccent,
    audioUrl: cleanAudioUrl || undefined,
    audioStorageMode: cleanAudioStorageMode,
    audioMimeType: cleanAudioMimeType || undefined,
    audioDurationSec: cleanAudioDurationSec || undefined,
    isCustom: true,
    items,
    createdAt: deck.createdAt || nowIso,
    updatedAt: nowIso,
  };
}

const AUDIO_CHUNK_CHAR_LIMIT = 450000;
const MAX_AUDIO_CHUNKS = 30;

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Không thể đọc dữ liệu audio.'));
    reader.readAsDataURL(blob);
  });
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType || 'audio/mpeg' });
}

export async function deleteDeckAudioChunks(deckId: string): Promise<void> {
  if (!DECK_ID_PATTERN.test(deckId) || deckId.length > MAX_DECK_ID_LEN) return;
  try {
    const snap = await getDocs(query(collection(db, 'decks', deckId, 'audioChunks'), limit(MAX_AUDIO_CHUNKS)));
    if (!snap.empty) {
      await Promise.all(
        snap.docs.map((d) => deleteDoc(doc(db, 'decks', deckId, 'audioChunks', d.id)).catch(() => {}))
      );
    }
  } catch {
    // ignore if subcollection doesn't exist
  }
}

export async function saveDictationAudio(
  deckId: string,
  fileOrBlob: Blob,
  mimeType: string,
  user: User
): Promise<{ audioStorageMode: AudioStorageMode; audioUrl?: string; audioMimeType: string }> {
  const cleanId = deckId.trim();
  const cleanMime = (mimeType || fileOrBlob.type || 'audio/mpeg').split(';')[0].trim().slice(0, 80);

  // 1. Try Firebase Storage first with a bounded timeout (falls back cleanly if Storage is not provisioned)
  try {
    const ext = cleanMime.includes('wav')
      ? 'wav'
      : cleanMime.includes('webm')
      ? 'webm'
      : cleanMime.includes('mp4') || cleanMime.includes('m4a')
      ? 'm4a'
      : cleanMime.includes('ogg')
      ? 'ogg'
      : 'mp3';
    const fileRef = storageRef(storage, `dictation-audio/${cleanId}/audio.${ext}`);
    const uploadedUrl = await Promise.race<string>([
      uploadBytes(fileRef, fileOrBlob, { contentType: cleanMime }).then(() => getDownloadURL(fileRef)),
      new Promise<string>((_, reject) =>
        window.setTimeout(() => reject(new Error('Storage upload timeout')), 7000)
      ),
    ]);
    if (uploadedUrl) {
      return { audioStorageMode: 'storage', audioUrl: uploadedUrl, audioMimeType: cleanMime };
    }
  } catch {
    // Fall back to bounded Firestore subcollection chunks for <5 min audio
  }

  // 2. Fallback: store bounded base64 slices in /decks/{deckId}/audioChunks/{index}
  const base64 = await blobToBase64(fileOrBlob);
  const totalChunks = Math.ceil(base64.length / AUDIO_CHUNK_CHAR_LIMIT);
  if (totalChunks === 0 || totalChunks > MAX_AUDIO_CHUNKS) {
    throw new Error('File audio quá lớn để lưu trực tiếp. Vui lòng chọn file nhỏ hơn (~9 MB) hoặc dán link MP3.');
  }

  // Delete any stale chunks first or after
  const existingSnap = await getDocs(
    query(collection(db, 'decks', cleanId, 'audioChunks'), limit(MAX_AUDIO_CHUNKS))
  ).catch(() => null);

  for (let idx = 0; idx < totalChunks; idx += 1) {
    const slice = base64.slice(idx * AUDIO_CHUNK_CHAR_LIMIT, (idx + 1) * AUDIO_CHUNK_CHAR_LIMIT);
    const chunkRef = doc(db, 'decks', cleanId, 'audioChunks', String(idx));
    const existingChunk = existingSnap?.docs.find((d) => d.id === String(idx));
    if (existingChunk?.exists()) {
      await updateDoc(chunkRef, {
        chunkIndex: idx,
        totalChunks,
        mimeType: cleanMime,
        data: slice,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(chunkRef, {
        chunkIndex: idx,
        totalChunks,
        mimeType: cleanMime,
        data: slice,
        ownerId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  }

  if (existingSnap && !existingSnap.empty) {
    const stale = existingSnap.docs.filter((d) => {
      const n = Number(d.id);
      return Number.isNaN(n) || n >= totalChunks;
    });
    if (stale.length > 0) {
      await Promise.all(
        stale.map((d) => deleteDoc(doc(db, 'decks', cleanId, 'audioChunks', d.id)).catch(() => {}))
      );
    }
  }

  return { audioStorageMode: 'chunks', audioMimeType: cleanMime };
}

export async function loadDictationAudioUrl(deck: VocabDeck): Promise<{ url: string; revokeOnCleanup: boolean } | null> {
  if (deck.audioUrl && (/^https?:\/\//i.test(deck.audioUrl) || /^\/[^/]/.test(deck.audioUrl))) {
    return { url: deck.audioUrl, revokeOnCleanup: false };
  }
  if (deck.audioStorageMode !== 'chunks') {
    return null;
  }

  const cacheKey = `${deck.id}__${deck.updatedAt || 'v1'}`;
  const cachedBlob = await getCachedAudioBlob(cacheKey);
  if (cachedBlob) {
    return { url: URL.createObjectURL(cachedBlob), revokeOnCleanup: true };
  }

  const path = `decks/${deck.id}/audioChunks`;
  try {
    const snap = await getDocs(query(collection(db, 'decks', deck.id, 'audioChunks'), limit(MAX_AUDIO_CHUNKS)));
    if (snap.empty) return null;

    const sorted = snap.docs
      .map((d) => d.data() as { chunkIndex?: number; mimeType?: string; data?: string })
      .filter((c) => typeof c.data === 'string' && typeof c.chunkIndex === 'number')
      .sort((a, b) => (a.chunkIndex ?? 0) - (b.chunkIndex ?? 0));

    if (sorted.length === 0) return null;
    const mimeType = deck.audioMimeType || sorted[0].mimeType || 'audio/mpeg';
    const fullBase64 = sorted.map((c) => c.data || '').join('');
    const blob = base64ToBlob(fullBase64, mimeType);
    await setCachedAudioBlob(cacheKey, blob);
    return { url: URL.createObjectURL(blob), revokeOnCleanup: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteDeckFromFirestore(deckId: string): Promise<void> {
  if (!DECK_ID_PATTERN.test(deckId) || deckId.length > MAX_DECK_ID_LEN) {
    return;
  }
  await deleteDeckAudioChunks(deckId);
  const path = `decks/${deckId}`;
  try {
    await deleteDoc(doc(db, 'decks', deckId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Classes CRUD ---

function docDataToClass(id: string, data: Record<string, unknown>): Classroom | null {
  if (typeof data.name !== 'string' || !data.name.trim()) return null;
  return {
    id,
    name: data.name,
    description: typeof data.description === 'string' ? data.description : '',
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : '',
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

export async function listClassesFromFirestore(user: User): Promise<Classroom[]> {
  if (!user.emailVerified) return [];
  const path = 'classes';
  try {
    const colRef = collection(db, path);
    const q = isAdminEmail(user.email)
      ? query(colRef, limit(100))
      : query(colRef, where('ownerId', '==', user.uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => docDataToClass(d.id, d.data() as Record<string, unknown>))
      .filter((c): c is Classroom => c !== null);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveClassToFirestore(
  input: { id?: string; name: string; description?: string },
  user: User
): Promise<Classroom> {
  const cleanId =
    (input.id || crypto.randomUUID?.() || `cls-${Date.now().toString(36)}`)
      .trim()
      .slice(0, MAX_DECK_ID_LEN);
  if (!DECK_ID_PATTERN.test(cleanId)) {
    throw new Error('ID lớp không hợp lệ.');
  }
  const cleanName = input.name.trim().slice(0, MAX_CLASS_NAME_LEN);
  if (!cleanName) {
    throw new Error('Tên lớp không được để trống.');
  }
  const cleanDesc = (input.description || '').trim().slice(0, MAX_CLASS_DESC_LEN);

  const path = `classes/${cleanId}`;
  const docRef = doc(db, 'classes', cleanId);

  let existsInDb = false;
  let existingCreatedAt: string | undefined;
  let existingOwnerId = user.uid;
  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      existsInDb = true;
      const d = existingSnap.data() as Record<string, unknown>;
      existingCreatedAt = toIsoString(d.createdAt);
      if (typeof d.ownerId === 'string' && d.ownerId) existingOwnerId = d.ownerId;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (existsInDb) {
    try {
      await updateDoc(docRef, {
        name: cleanName,
        description: cleanDesc,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    try {
      await setDoc(docRef, {
        id: cleanId,
        name: cleanName,
        description: cleanDesc,
        ownerId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  const nowIso = new Date().toISOString();
  return {
    id: cleanId,
    name: cleanName,
    description: cleanDesc,
    ownerId: existingOwnerId,
    createdAt: existingCreatedAt || nowIso,
    updatedAt: nowIso,
  };
}

export async function deleteClassFromFirestore(classId: string): Promise<void> {
  if (!DECK_ID_PATTERN.test(classId) || classId.length > MAX_DECK_ID_LEN) return;
  try {
    const lbSnap = await getDocs(query(collection(db, 'classes', classId, 'leaderboard'), limit(100)));
    if (!lbSnap.empty) {
      await Promise.all(
        lbSnap.docs.map((d) => deleteDoc(doc(db, 'classes', classId, 'leaderboard', d.id)).catch(() => {}))
      );
    }
  } catch {
    // ignore leaderboard cleanup error if class does not exist
  }
  const path = `classes/${classId}`;
  try {
    await deleteDoc(doc(db, 'classes', classId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Students CRUD & Verification ---

function docDataToStudent(id: string, data: Record<string, unknown>): StudentMember | null {
  if (typeof data.classId !== 'string' || !data.classId) return null;
  return {
    username: typeof data.username === 'string' ? data.username : id,
    displayName: typeof data.displayName === 'string' ? data.displayName : '',
    classId: data.classId,
    className: typeof data.className === 'string' ? data.className : '',
    active: typeof data.active === 'boolean' ? data.active : true,
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : '',
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

export async function verifyStudentUsername(rawUsername: string): Promise<StudentMember | null> {
  const clean = normalizeUsername(rawUsername);
  if (!clean || clean.length > MAX_STUDENT_USERNAME_LEN || !STUDENT_USERNAME_PATTERN.test(clean)) {
    return null;
  }
  const path = `students/${clean}`;
  try {
    const snap = await getDoc(doc(db, 'students', clean));
    if (!snap.exists()) return null;
    const student = docDataToStudent(snap.id, snap.data() as Record<string, unknown>);
    if (!student || !student.active) return null;
    return student;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function listStudentsFromFirestore(user: User): Promise<StudentMember[]> {
  if (!user.emailVerified) return [];
  const path = 'students';
  try {
    const colRef = collection(db, path);
    const q = isAdminEmail(user.email)
      ? query(colRef, limit(200))
      : query(colRef, where('ownerId', '==', user.uid), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => docDataToStudent(d.id, d.data() as Record<string, unknown>))
      .filter((s): s is StudentMember => s !== null);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveStudentToFirestore(
  input: {
    username: string;
    displayName?: string;
    classId: string;
    className: string;
    active?: boolean;
  },
  user: User
): Promise<StudentMember> {
  const cleanUsername = normalizeUsername(input.username);
  if (
    !cleanUsername ||
    cleanUsername.length > MAX_STUDENT_USERNAME_LEN ||
    !STUDENT_USERNAME_PATTERN.test(cleanUsername)
  ) {
    throw new Error('Username chỉ gồm chữ thường không dấu, số, gạch dưới (_) hoặc gạch ngang (-).');
  }
  const cleanDisplay = (input.displayName || '').trim().slice(0, MAX_STUDENT_DISPLAY_NAME_LEN);
  const cleanClassId = input.classId.trim();
  const cleanClassName = input.className.trim().slice(0, MAX_CLASS_NAME_LEN);
  if (!cleanClassId || !DECK_ID_PATTERN.test(cleanClassId) || !cleanClassName) {
    throw new Error('Vui lòng chọn lớp cho học sinh.');
  }
  const isActive = typeof input.active === 'boolean' ? input.active : true;

  const path = `students/${cleanUsername}`;
  const docRef = doc(db, 'students', cleanUsername);

  let existsInDb = false;
  let existingCreatedAt: string | undefined;
  let existingOwnerId = user.uid;
  let previousClassId = '';
  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      existsInDb = true;
      const d = snap.data() as Record<string, unknown>;
      existingCreatedAt = toIsoString(d.createdAt);
      if (typeof d.ownerId === 'string' && d.ownerId) existingOwnerId = d.ownerId;
      if (typeof d.classId === 'string' && d.classId) previousClassId = d.classId;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (existsInDb) {
    try {
      await updateDoc(docRef, {
        displayName: cleanDisplay,
        classId: cleanClassId,
        className: cleanClassName,
        active: isActive,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    try {
      await setDoc(docRef, {
        username: cleanUsername,
        displayName: cleanDisplay,
        classId: cleanClassId,
        className: cleanClassName,
        active: isActive,
        ownerId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  const nowIso = new Date().toISOString();
  const savedStudent: StudentMember = {
    username: cleanUsername,
    displayName: cleanDisplay,
    classId: cleanClassId,
    className: cleanClassName,
    active: isActive,
    ownerId: existingOwnerId,
    createdAt: existingCreatedAt || nowIso,
    updatedAt: nowIso,
  };

  try {
    let migratedRecords: Record<string, LeaderboardRecordSummary> | undefined;
    let migratedLastDeckTitle = '';
    let migratedLastMode: TrackedMode | '' = '';
    if (previousClassId && previousClassId !== cleanClassId && DECK_ID_PATTERN.test(previousClassId)) {
      const oldLbRef = doc(db, 'classes', previousClassId, 'leaderboard', cleanUsername);
      const oldLbSnap = await getDoc(oldLbRef).catch(() => null);
      if (oldLbSnap?.exists()) {
        const parsedOld = docDataToLeaderboardEntry(oldLbSnap.data() as Record<string, unknown>);
        if (parsedOld) {
          migratedRecords = parsedOld.records;
          migratedLastDeckTitle = parsedOld.lastDeckTitle;
          migratedLastMode = parsedOld.lastMode;
        }
        await deleteDoc(oldLbRef).catch(() => {});
      }
    }
    await upsertStudentLeaderboardEntry(savedStudent, undefined, {
      allowActiveChange: true,
      seedRecords: migratedRecords,
      seedLastDeckTitle: migratedLastDeckTitle,
      seedLastMode: migratedLastMode,
    });
  } catch {
    // keep student save resilient even if leaderboard sync fails transiently
  }

  return savedStudent;
}

export async function deleteStudentFromFirestore(username: string, classId?: string): Promise<void> {
  const clean = normalizeUsername(username);
  if (!clean || !STUDENT_USERNAME_PATTERN.test(clean)) return;
  let targetClassId = classId && DECK_ID_PATTERN.test(classId) ? classId : '';
  if (!targetClassId) {
    try {
      const snap = await getDoc(doc(db, 'students', clean));
      if (snap.exists()) {
        const cid = snap.data()?.classId;
        if (typeof cid === 'string' && DECK_ID_PATTERN.test(cid)) targetClassId = cid;
      }
    } catch {
      // ignore
    }
  }
  if (targetClassId) {
    try {
      await deleteDoc(doc(db, 'classes', targetClassId, 'leaderboard', clean));
    } catch {
      // ignore if leaderboard doc doesn't exist
    }
  }
  const path = `students/${clean}`;
  try {
    await deleteDoc(doc(db, 'students', clean));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Deck Progress Tracking ---

function clampInt(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, Math.round(val)));
}

function docDataToDeckProgress(id: string, data: Record<string, unknown>): DeckProgressRecord | null {
  if (typeof data.username !== 'string' || typeof data.deckId !== 'string') return null;
  const modeVal = data.lastMode;
  const validModes: TrackedMode[] = [
    'typing',
    'dictation',
    'cloze',
    'scramble',
    'choice',
    'flashcards',
    'wordbank',
    'video',
    'game',
  ];
  const lastMode: TrackedMode =
    typeof modeVal === 'string' && validModes.includes(modeVal as TrackedMode)
      ? (modeVal as TrackedMode)
      : 'typing';

  return {
    id,
    username: data.username,
    displayName: typeof data.displayName === 'string' ? data.displayName : '',
    classId: typeof data.classId === 'string' ? data.classId : '',
    className: typeof data.className === 'string' ? data.className : '',
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : '',
    deckId: data.deckId,
    deckTitle: typeof data.deckTitle === 'string' ? data.deckTitle : data.deckId,
    score: typeof data.score === 'number' ? data.score : 0,
    bestScore: typeof data.bestScore === 'number' ? data.bestScore : 0,
    totalItems: typeof data.totalItems === 'number' ? data.totalItems : 1,
    correctCount: typeof data.correctCount === 'number' ? data.correctCount : 0,
    wrongCount: typeof data.wrongCount === 'number' ? data.wrongCount : 0,
    masteredCount: typeof data.masteredCount === 'number' ? data.masteredCount : 0,
    completed: Boolean(data.completed),
    lastMode,
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

export async function recordStudentDeckProgress(
  student: StudentMember,
  payload: {
    deckId: string;
    deckTitle: string;
    score: number;
    totalItems: number;
    correctCount: number;
    wrongCount: number;
    masteredCount: number;
    completed: boolean;
    lastMode: TrackedMode;
  }
): Promise<void> {
  const cleanUsername = normalizeUsername(student.username);
  const cleanDeckId = payload.deckId.trim();
  if (
    !STUDENT_USERNAME_PATTERN.test(cleanUsername) ||
    !DECK_ID_PATTERN.test(cleanDeckId) ||
    !student.ownerId ||
    !student.classId
  ) {
    return;
  }

  const progressId = `${cleanUsername}__${cleanDeckId}__${payload.lastMode}`;
  if (progressId.length > 240) return;

  const path = `deckProgress/${progressId}`;
  const docRef = doc(db, 'deckProgress', progressId);

  let existsInDb = false;
  let prevScore = 0;
  let prevBestScore = 0;
  let prevCorrect = 0;
  let prevWrong = 0;
  let prevMastered = 0;
  let prevCompleted = false;
  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      existsInDb = true;
      const prev = snap.data() as Record<string, unknown>;
      if (typeof prev.score === 'number') prevScore = prev.score;
      if (typeof prev.bestScore === 'number') prevBestScore = prev.bestScore;
      if (typeof prev.correctCount === 'number') prevCorrect = prev.correctCount;
      if (typeof prev.wrongCount === 'number') prevWrong = prev.wrongCount;
      if (typeof prev.masteredCount === 'number') prevMastered = prev.masteredCount;
      if (typeof prev.completed === 'boolean') prevCompleted = prev.completed;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const cleanTotal = clampInt(payload.totalItems, 1, 500);
  const rawScore = clampInt(payload.score, 0, 100000);
  const rawCorrect = clampInt(payload.correctCount, 0, 500);
  const rawWrong = clampInt(payload.wrongCount, 0, 500);
  const rawMastered = clampInt(payload.masteredCount, 0, 500);

  // Preserve higher/completed session progress if the student reloads and only tries a few items
  const keepPrevStats =
    existsInDb &&
    prevCompleted &&
    !payload.completed &&
    rawCorrect + rawWrong < prevCorrect + prevWrong;

  const cleanScore = keepPrevStats ? clampInt(Math.max(prevScore, rawScore), 0, 100000) : rawScore;
  const cleanBest = clampInt(Math.max(prevBestScore, cleanScore), 0, 100000);
  const cleanCorrect = keepPrevStats ? clampInt(prevCorrect, 0, 500) : rawCorrect;
  const cleanWrong = keepPrevStats ? clampInt(prevWrong, 0, 500) : rawWrong;
  const cleanMastered = clampInt(Math.max(prevMastered, rawMastered), 0, 500);
  const cleanCompleted = Boolean(prevCompleted || payload.completed);
  const cleanDeckTitle = payload.deckTitle.trim().slice(0, MAX_DECK_TITLE_LEN) || cleanDeckId;
  const cleanDisplayName = student.displayName.trim().slice(0, MAX_STUDENT_DISPLAY_NAME_LEN);
  const cleanClassName = student.className.trim().slice(0, MAX_CLASS_NAME_LEN) || student.classId;

  if (existsInDb) {
    try {
      await updateDoc(docRef, {
        displayName: cleanDisplayName,
        className: cleanClassName,
        deckTitle: cleanDeckTitle,
        score: cleanScore,
        bestScore: cleanBest,
        totalItems: cleanTotal,
        correctCount: cleanCorrect,
        wrongCount: cleanWrong,
        masteredCount: cleanMastered,
        completed: cleanCompleted,
        lastMode: payload.lastMode,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    try {
      await setDoc(docRef, {
        id: progressId,
        username: cleanUsername,
        displayName: cleanDisplayName,
        classId: student.classId,
        className: cleanClassName,
        ownerId: student.ownerId,
        deckId: cleanDeckId,
        deckTitle: cleanDeckTitle,
        score: cleanScore,
        bestScore: cleanBest,
        totalItems: cleanTotal,
        correctCount: cleanCorrect,
        wrongCount: cleanWrong,
        masteredCount: cleanMastered,
        completed: cleanCompleted,
        lastMode: payload.lastMode,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  try {
    await upsertStudentLeaderboardEntry(student, {
      deckId: cleanDeckId,
      deckTitle: cleanDeckTitle,
      mode: payload.lastMode,
      score: cleanScore,
      bestScore: cleanBest,
      totalItems: cleanTotal,
      correctCount: cleanCorrect,
      wrongCount: cleanWrong,
      masteredCount: cleanMastered,
      completed: cleanCompleted,
      updatedAtIso: new Date().toISOString(),
    });
  } catch {
    // keep deckProgress write resilient if leaderboard sync hits transient network issues
  }
}

export async function listDeckProgressFromFirestore(user: User): Promise<DeckProgressRecord[]> {
  if (!user.emailVerified) return [];
  const path = 'deckProgress';
  try {
    const colRef = collection(db, path);
    const q = isAdminEmail(user.email)
      ? query(colRef, limit(300))
      : query(colRef, where('ownerId', '==', user.uid), limit(300));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => docDataToDeckProgress(d.id, d.data() as Record<string, unknown>))
      .filter((r): r is DeckProgressRecord => r !== null);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteDeckProgressFromFirestore(progressId: string): Promise<void> {
  if (!DECK_ID_PATTERN.test(progressId) || progressId.length > 240) return;
  const path = `deckProgress/${progressId}`;
  try {
    await deleteDoc(doc(db, 'deckProgress', progressId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function removeLeaderboardRecord(
  username: string,
  classId: string,
  deckId: string,
  mode: TrackedMode
): Promise<void> {
  const cleanUsername = normalizeUsername(username);
  const cleanClassId = classId.trim();
  const cleanDeckId = deckId.trim();
  if (
    !STUDENT_USERNAME_PATTERN.test(cleanUsername) ||
    !DECK_ID_PATTERN.test(cleanClassId) ||
    !DECK_ID_PATTERN.test(cleanDeckId)
  ) {
    return;
  }
  const path = `classes/${cleanClassId}/leaderboard/${cleanUsername}`;
  const docRef = doc(db, 'classes', cleanClassId, 'leaderboard', cleanUsername);
  try {
    const snap = await getDoc(docRef);
    if (!snap.exists()) return;
    const entry = docDataToLeaderboardEntry(snap.data() as Record<string, unknown>);
    if (!entry) return;
    const key = `${cleanDeckId}__${mode}`;
    if (!(key in entry.records)) return;
    const nextRecords = { ...entry.records };
    delete nextRecords[key];
    const aggregates = computeLeaderboardAggregates(nextRecords);
    await updateDoc(docRef, {
      ...aggregates,
      records: nextRecords,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // ignore cleanup failure if teacher lacks access or entry missing
  }
}

// --- Class Leaderboard ---

const VALID_TRACKED_MODES: TrackedMode[] = [
  'typing',
  'dictation',
  'cloze',
  'scramble',
  'choice',
  'flashcards',
  'wordbank',
  'video',
  'game',
];

function sanitizeRecordSummary(raw: unknown): LeaderboardRecordSummary | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const deckId = typeof r.deckId === 'string' ? r.deckId.trim().slice(0, MAX_DECK_ID_LEN) : '';
  const modeVal = r.mode;
  if (!deckId || !DECK_ID_PATTERN.test(deckId)) return null;
  if (typeof modeVal !== 'string' || !VALID_TRACKED_MODES.includes(modeVal as TrackedMode)) return null;
  const mode = modeVal as TrackedMode;

  const clean: LeaderboardRecordSummary = {
    deckId,
    deckTitle:
      typeof r.deckTitle === 'string' && r.deckTitle.trim()
        ? r.deckTitle.trim().slice(0, MAX_DECK_TITLE_LEN)
        : deckId,
    mode,
    bestScore: clampInt(typeof r.bestScore === 'number' ? r.bestScore : 0, 0, 100000),
    score: clampInt(typeof r.score === 'number' ? r.score : 0, 0, 100000),
    totalItems: clampInt(typeof r.totalItems === 'number' ? r.totalItems : 1, 1, 500),
    correctCount: clampInt(typeof r.correctCount === 'number' ? r.correctCount : 0, 0, 500),
    wrongCount: clampInt(typeof r.wrongCount === 'number' ? r.wrongCount : 0, 0, 500),
    masteredCount: clampInt(typeof r.masteredCount === 'number' ? r.masteredCount : 0, 0, 500),
    completed: Boolean(r.completed),
  };
  if (typeof r.updatedAtIso === 'string' && r.updatedAtIso) {
    clean.updatedAtIso = r.updatedAtIso.slice(0, 40);
  }
  return clean;
}

function sanitizeRecordsMap(raw: unknown): Record<string, LeaderboardRecordSummary> {
  if (!raw || typeof raw !== 'object') return {};
  const entries: Array<[string, LeaderboardRecordSummary]> = [];
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const clean = sanitizeRecordSummary(v);
    if (!clean) continue;
    const key = `${clean.deckId}__${clean.mode}`;
    if (k && key.length <= 160) {
      entries.push([key, clean]);
    }
  }
  if (entries.length > 300) {
    entries.sort((a, b) => (b[1].updatedAtIso || '').localeCompare(a[1].updatedAtIso || ''));
    entries.length = 300;
  }
  return Object.fromEntries(entries);
}

function computeLeaderboardAggregates(records: Record<string, LeaderboardRecordSummary>) {
  let studyScore = 0;
  let gameScore = 0;
  let completedCount = 0;
  let correctTotal = 0;
  let wrongTotal = 0;
  const maxMasteredByDeck = new Map<string, number>();

  for (const rec of Object.values(records)) {
    if (rec.mode === 'game') {
      gameScore += rec.bestScore;
    } else {
      studyScore += rec.bestScore;
    }
    if (rec.completed) completedCount += 1;
    correctTotal += rec.correctCount;
    wrongTotal += rec.wrongCount;
    const prevMastered = maxMasteredByDeck.get(rec.deckId) || 0;
    if (rec.masteredCount > prevMastered) {
      maxMasteredByDeck.set(rec.deckId, rec.masteredCount);
    }
  }

  let masteredTotal = 0;
  for (const m of maxMasteredByDeck.values()) {
    masteredTotal += m;
  }

  return {
    studyScore: clampInt(studyScore, 0, 1000000),
    gameScore: clampInt(gameScore, 0, 1000000),
    completedCount: clampInt(completedCount, 0, 5000),
    masteredTotal: clampInt(masteredTotal, 0, 50000),
    correctTotal: clampInt(correctTotal, 0, 500000),
    wrongTotal: clampInt(wrongTotal, 0, 500000),
  };
}

function docDataToLeaderboardEntry(data: Record<string, unknown>): ClassLeaderboardEntry | null {
  if (typeof data.username !== 'string' || typeof data.classId !== 'string') return null;
  const records = sanitizeRecordsMap(data.records);
  const rawLastMode = typeof data.lastMode === 'string' ? data.lastMode : '';
  const lastMode: TrackedMode | '' = VALID_TRACKED_MODES.includes(rawLastMode as TrackedMode)
    ? (rawLastMode as TrackedMode)
    : '';
  return {
    username: data.username,
    displayName: typeof data.displayName === 'string' ? data.displayName : '',
    classId: data.classId,
    className: typeof data.className === 'string' ? data.className : data.classId,
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : '',
    active: typeof data.active === 'boolean' ? data.active : true,
    studyScore: typeof data.studyScore === 'number' ? data.studyScore : 0,
    gameScore: typeof data.gameScore === 'number' ? data.gameScore : 0,
    completedCount: typeof data.completedCount === 'number' ? data.completedCount : 0,
    masteredTotal: typeof data.masteredTotal === 'number' ? data.masteredTotal : 0,
    correctTotal: typeof data.correctTotal === 'number' ? data.correctTotal : 0,
    wrongTotal: typeof data.wrongTotal === 'number' ? data.wrongTotal : 0,
    records,
    lastDeckTitle: typeof data.lastDeckTitle === 'string' ? data.lastDeckTitle : '',
    lastMode,
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

async function upsertStudentLeaderboardEntry(
  student: StudentMember,
  recordUpdate?: LeaderboardRecordSummary,
  options?: {
    allowActiveChange?: boolean;
    seedRecords?: Record<string, LeaderboardRecordSummary>;
    seedLastDeckTitle?: string;
    seedLastMode?: TrackedMode | '';
  }
): Promise<void> {
  const cleanUsername = normalizeUsername(student.username);
  const cleanClassId = student.classId.trim();
  if (
    !STUDENT_USERNAME_PATTERN.test(cleanUsername) ||
    !DECK_ID_PATTERN.test(cleanClassId) ||
    !student.ownerId
  ) {
    return;
  }

  const path = `classes/${cleanClassId}/leaderboard/${cleanUsername}`;
  const docRef = doc(db, 'classes', cleanClassId, 'leaderboard', cleanUsername);

  let existsInDb = false;
  let existingEntry: ClassLeaderboardEntry | null = null;
  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      existsInDb = true;
      existingEntry = docDataToLeaderboardEntry(snap.data() as Record<string, unknown>);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const mergedRecords: Record<string, LeaderboardRecordSummary> = {
    ...(options?.seedRecords || {}),
    ...(existingEntry?.records || {}),
  };

  if (recordUpdate) {
    const key = `${recordUpdate.deckId}__${recordUpdate.mode}`;
    const prev = mergedRecords[key];
    mergedRecords[key] = prev
      ? {
          ...recordUpdate,
          bestScore: Math.max(prev.bestScore, recordUpdate.bestScore),
          masteredCount: Math.max(prev.masteredCount, recordUpdate.masteredCount),
          completed: Boolean(prev.completed || recordUpdate.completed),
        }
      : recordUpdate;
  }

  const boundedRecords = sanitizeRecordsMap(mergedRecords);
  const aggregates = computeLeaderboardAggregates(boundedRecords);
  const cleanDisplayName = student.displayName.trim().slice(0, MAX_STUDENT_DISPLAY_NAME_LEN);
  const cleanClassName = student.className.trim().slice(0, MAX_CLASS_NAME_LEN) || cleanClassId;
  const cleanLastDeckTitle = (
    recordUpdate?.deckTitle ||
    existingEntry?.lastDeckTitle ||
    options?.seedLastDeckTitle ||
    ''
  )
    .trim()
    .slice(0, MAX_DECK_TITLE_LEN);
  const cleanLastMode: TrackedMode | '' =
    recordUpdate?.mode || existingEntry?.lastMode || options?.seedLastMode || '';

  if (existsInDb) {
    const updatePayload: Record<string, unknown> = {
      displayName: cleanDisplayName,
      className: cleanClassName,
      ...aggregates,
      records: boundedRecords,
      lastDeckTitle: cleanLastDeckTitle,
      lastMode: cleanLastMode,
      updatedAt: serverTimestamp(),
    };
    if (options?.allowActiveChange) {
      updatePayload.active = student.active;
    }
    try {
      await updateDoc(docRef, updatePayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    try {
      await setDoc(docRef, {
        username: cleanUsername,
        displayName: cleanDisplayName,
        classId: cleanClassId,
        className: cleanClassName,
        ownerId: student.ownerId,
        active: student.active,
        ...aggregates,
        records: boundedRecords,
        lastDeckTitle: cleanLastDeckTitle,
        lastMode: cleanLastMode,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
}

export async function listClassLeaderboard(classId: string): Promise<ClassLeaderboardEntry[]> {
  const cleanClassId = classId.trim();
  if (!cleanClassId || !DECK_ID_PATTERN.test(cleanClassId) || cleanClassId.length > MAX_DECK_ID_LEN) {
    return [];
  }
  const path = `classes/${cleanClassId}/leaderboard`;
  try {
    const colRef = collection(db, 'classes', cleanClassId, 'leaderboard');
    const q = query(colRef, limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => docDataToLeaderboardEntry(d.data() as Record<string, unknown>))
      .filter((entry): entry is ClassLeaderboardEntry => entry !== null);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function syncClassLeaderboardsFromProgress(
  user: User,
  students: StudentMember[],
  progressRecords: DeckProgressRecord[]
): Promise<number> {
  if (!user.emailVerified || students.length === 0) return 0;

  const progressByUser = new Map<string, DeckProgressRecord[]>();
  for (const rec of progressRecords) {
    const uname = normalizeUsername(rec.username);
    const list = progressByUser.get(uname) || [];
    list.push(rec);
    progressByUser.set(uname, list);
  }

  const studentsByClass = new Map<string, StudentMember[]>();
  for (const stu of students) {
    if (!stu.classId || !DECK_ID_PATTERN.test(stu.classId)) continue;
    const list = studentsByClass.get(stu.classId) || [];
    list.push(stu);
    studentsByClass.set(stu.classId, list);
  }

  let updatedCount = 0;

  for (const [classId, classStudents] of studentsByClass.entries()) {
    let existingEntries: ClassLeaderboardEntry[] = [];
    try {
      existingEntries = await listClassLeaderboard(classId);
    } catch {
      existingEntries = [];
    }
    const existingByUsername = new Map(existingEntries.map((e) => [e.username, e]));

    for (const stu of classStudents) {
      const uname = normalizeUsername(stu.username);
      const userProgress = progressByUser.get(uname) || [];
      const builtRecords: Record<string, LeaderboardRecordSummary> = {};
      let latestIso = '';
      let latestDeckTitle = '';
      let latestMode: TrackedMode | '' = '';

      // Sort legacy records first, per-mode records after so per-mode wins on tie
      const sorted = [...userProgress].sort((a, b) => {
        const aPerMode = a.id === `${a.username}__${a.deckId}__${a.lastMode}` ? 1 : 0;
        const bPerMode = b.id === `${b.username}__${b.deckId}__${b.lastMode}` ? 1 : 0;
        if (aPerMode !== bPerMode) return aPerMode - bPerMode;
        return (a.updatedAt || '').localeCompare(b.updatedAt || '');
      });

      for (const r of sorted) {
        if (!r.deckId || !DECK_ID_PATTERN.test(r.deckId)) continue;
        const key = `${r.deckId}__${r.lastMode}`;
        const prev = builtRecords[key];
        builtRecords[key] = {
          deckId: r.deckId,
          deckTitle: r.deckTitle || r.deckId,
          mode: r.lastMode,
          bestScore: prev ? Math.max(prev.bestScore, r.bestScore) : r.bestScore,
          score: r.score,
          totalItems: Math.max(1, r.totalItems),
          correctCount: r.correctCount,
          wrongCount: r.wrongCount,
          masteredCount: prev ? Math.max(prev.masteredCount, r.masteredCount) : r.masteredCount,
          completed: Boolean(prev?.completed || r.completed),
          updatedAtIso: r.updatedAt,
        };
        if ((r.updatedAt || '') >= latestIso) {
          latestIso = r.updatedAt || '';
          latestDeckTitle = r.deckTitle || r.deckId;
          latestMode = r.lastMode;
        }
      }

      const existing = existingByUsername.get(uname);
      const mergedRecords: Record<string, LeaderboardRecordSummary> = {
        ...(existing?.records || {}),
      };
      for (const [k, rec] of Object.entries(builtRecords)) {
        const prev = mergedRecords[k];
        if (!prev) {
          mergedRecords[k] = rec;
        } else {
          mergedRecords[k] = {
            ...rec,
            bestScore: Math.max(prev.bestScore, rec.bestScore),
            masteredCount: Math.max(prev.masteredCount, rec.masteredCount),
            completed: Boolean(prev.completed || rec.completed),
            updatedAtIso:
              (prev.updatedAtIso || '') > (rec.updatedAtIso || '')
                ? prev.updatedAtIso
                : rec.updatedAtIso,
          };
        }
      }

      const nextAgg = computeLeaderboardAggregates(sanitizeRecordsMap(mergedRecords));
      const nextRecordKeysCount = Object.keys(mergedRecords).length;
      const existingRecordKeysCount = existing ? Object.keys(existing.records).length : -1;

      const needsSync =
        !existing ||
        existing.displayName !== stu.displayName ||
        existing.className !== stu.className ||
        existing.active !== stu.active ||
        existing.studyScore !== nextAgg.studyScore ||
        existing.gameScore !== nextAgg.gameScore ||
        existing.completedCount !== nextAgg.completedCount ||
        existing.masteredTotal !== nextAgg.masteredTotal ||
        existingRecordKeysCount !== nextRecordKeysCount;

      if (needsSync) {
        try {
          await upsertStudentLeaderboardEntry(stu, undefined, {
            allowActiveChange: true,
            seedRecords: mergedRecords,
            seedLastDeckTitle: latestDeckTitle,
            seedLastMode: latestMode,
          });
          updatedCount += 1;
        } catch {
          // continue syncing remaining classmates
        }
      }
    }
  }

  return updatedCount;
}

// --- User Progress (Google-authenticated users) ---

export async function loadUserProgressFromFirestore(
  userId: string
): Promise<UserProgressPayload | null> {
  if (!DECK_ID_PATTERN.test(userId) || userId.length > MAX_DECK_ID_LEN) {
    return null;
  }
  const path = `users/${userId}`;
  try {
    const snap = await getDoc(doc(db, 'users', userId));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    return {
      masteryMap:
        data.masteryMap && typeof data.masteryMap === 'object'
          ? (data.masteryMap as Record<string, boolean>)
          : {},
      bestScores:
        data.bestScores && typeof data.bestScores === 'object'
          ? (data.bestScores as Record<string, number>)
          : {},
      hiddenBuiltInIds: Array.isArray(data.hiddenBuiltInIds)
        ? data.hiddenBuiltInIds.filter((id): id is string => typeof id === 'string').slice(0, 50)
        : [],
      direction: data.direction === 'en-to-vi' ? 'en-to-vi' : 'vi-to-en',
      autoSpeak: typeof data.autoSpeak === 'boolean' ? data.autoSpeak : true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProgressToFirestore(
  userId: string,
  payload: UserProgressPayload
): Promise<void> {
  if (!DECK_ID_PATTERN.test(userId) || userId.length > MAX_DECK_ID_LEN) {
    return;
  }
  const path = `users/${userId}`;
  const docRef = doc(db, 'users', userId);

  const sanitizedMastery: Record<string, boolean> = {};
  for (const [k, v] of Object.entries(payload.masteryMap).slice(0, 2000)) {
    if (typeof v === 'boolean') sanitizedMastery[k] = v;
  }

  const sanitizedScores: Record<string, number> = {};
  for (const [k, v] of Object.entries(payload.bestScores).slice(0, 200)) {
    if (typeof v === 'number' && Number.isFinite(v)) sanitizedScores[k] = v;
  }

  const sanitizedHidden = payload.hiddenBuiltInIds
    .filter((id) => typeof id === 'string' && id.length <= 128)
    .slice(0, 50);

  let existsInDb = false;
  try {
    const existing = await getDoc(docRef);
    existsInDb = existing.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (existsInDb) {
    try {
      await updateDoc(docRef, {
        masteryMap: sanitizedMastery,
        bestScores: sanitizedScores,
        hiddenBuiltInIds: sanitizedHidden,
        direction: payload.direction,
        autoSpeak: payload.autoSpeak,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    try {
      await setDoc(docRef, {
        userId,
        masteryMap: sanitizedMastery,
        bestScores: sanitizedScores,
        hiddenBuiltInIds: sanitizedHidden,
        direction: payload.direction,
        autoSpeak: payload.autoSpeak,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
}
