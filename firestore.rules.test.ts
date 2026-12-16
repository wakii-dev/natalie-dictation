/**
 * Security test suite covering the Dirty Dozen payloads defined in security_spec.md.
 * Run against Firebase Firestore Emulator with @firebase/rules-unit-testing when testing locally.
 */
import { readFileSync } from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';

const ADMIN_EMAIL = 'minhnhu2610.NTMN@gmail.com';

async function runTests() {
  const testEnv: RulesTestEnvironment = await initializeTestEnvironment({
    projectId: 'possible-lens-5v85f',
    firestore: {
      rules: readFileSync('firestore.rules', 'utf8'),
    },
  });

  const validDeck = (ownerId: string, deckId = 'deck-1') => ({
    id: deckId,
    title: 'Unit 1 Vocabulary',
    subtitle: 'Bộ từ vựng · 1 từ',
    isCustom: true,
    ownerId,
    items: [{ id: `${deckId}-1`, vi: 'quả táo', en: 'apple' }],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const anonDb = testEnv.unauthenticatedContext().firestore();
  const userADb = testEnv.authenticatedContext('userA', { email: 'a@example.com', email_verified: true }).firestore();
  const userBDb = testEnv.authenticatedContext('userB', { email: 'b@example.com', email_verified: true }).firestore();
  const unverifiedDb = testEnv.authenticatedContext('unverified', { email: ADMIN_EMAIL, email_verified: false }).firestore();
  const adminDb = testEnv.authenticatedContext('admin1', { email: ADMIN_EMAIL, email_verified: true }).firestore();

  // 1. Unauthenticated Deck Create -> FAIL
  await assertFails(setDoc(doc(anonDb, 'decks', 'deck-1'), validDeck('anon')));
  // 2. Identity Spoofing -> FAIL
  await assertFails(setDoc(doc(userADb, 'decks', 'deck-1'), validDeck('userB')));
  // 3. Unverified Email Write -> FAIL
  await assertFails(setDoc(doc(unverifiedDb, 'decks', 'deck-1'), validDeck('unverified')));
  // 4. Ghost Field -> FAIL
  await assertFails(setDoc(doc(userADb, 'decks', 'deck-1'), { ...validDeck('userA'), isVerified: true }));
  // 5. ID Poisoning -> FAIL
  await assertFails(setDoc(doc(userADb, 'decks', 'a'.repeat(300)), validDeck('userA', 'a'.repeat(300))));
  // 6. Timestamp Tampering -> FAIL
  await assertFails(setDoc(doc(userADb, 'decks', 'deck-1'), { ...validDeck('userA'), createdAt: new Date(0) }));

  // Valid create by userA succeeds
  await assertSucceeds(setDoc(doc(userADb, 'decks', 'deck-1'), validDeck('userA')));
  // 7. Immortal Field Mutation -> FAIL
  await assertFails(updateDoc(doc(userADb, 'decks', 'deck-1'), { ownerId: 'userB', updatedAt: serverTimestamp() }));
  // 8. Value Poisoning -> FAIL
  await assertFails(updateDoc(doc(userADb, 'decks', 'deck-1'), { items: [], updatedAt: serverTimestamp() }));
  // 9. Unauthorized Collection Scrape -> FAIL
  await assertFails(getDocs(collection(userBDb, 'decks')));
  // 10. Cross-User Progress Read -> FAIL
  await assertFails(getDoc(doc(userADb, 'users', 'userB')));
  // 11. Admin Email Spoof -> FAIL
  await assertFails(updateDoc(doc(unverifiedDb, 'decks', 'deck-1'), { title: 'Hacked', updatedAt: serverTimestamp() }));
  // 12. Self-Assigned Admin Escalation -> FAIL
  await assertFails(setDoc(doc(userADb, 'admins', 'userA'), { userId: 'userA', createdAt: serverTimestamp() }));
  // Admin can update userA's deck -> SUCCEED
  await assertSucceeds(updateDoc(doc(adminDb, 'decks', 'deck-1'), { title: 'Updated by Admin', updatedAt: serverTimestamp() }));
  // Unbounded leaderboard list without limit -> FAIL
  await assertFails(getDocs(collection(anonDb, 'classes', 'class-1', 'leaderboard')));
  // Dictation deck without vi translation -> SUCCEED
  await assertSucceeds(setDoc(doc(userADb, 'decks', 'dict-1'), {
    id: 'dict-1',
    title: 'Passage 1',
    subtitle: 'Dictation · 1 câu',
    deckType: 'dictation',
    accent: 'en-GB',
    audioStorageMode: 'none',
    isCustom: true,
    ownerId: 'userA',
    items: [{ id: 'dict-1-1', vi: '', en: 'Yesterday I went to the park.', startSec: 0, endSec: 3.5 }],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }));
  // Unauthenticated audio chunk write -> FAIL
  await assertFails(setDoc(doc(anonDb, 'decks', 'dict-1', 'audioChunks', '0'), {
    chunkIndex: 0,
    totalChunks: 1,
    mimeType: 'audio/mpeg',
    data: 'AAAA',
    ownerId: 'anon',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }));

  await testEnv.cleanup();
}

void runTests;
