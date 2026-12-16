# Firestore Security Specification

## 1. Data Invariants
1. **Default Deny**: Any unmatched Firestore path is denied (`read, write: if false`).
2. **Deck Identity & Bounds**:
   - Every `/decks/{deckId}` document must have a valid ID (`^[a-zA-Z0-9_\-]+$`, max 128 chars), matching `data.id == deckId`.
   - `ownerId` must equal `request.auth.uid` on creation and is immutable thereafter.
   - `title` (`1..200` chars), `subtitle` (`0..300` chars), optional `grade` (`0..60` chars), optional `deckType` (`vocab` | `dictation`), optional `accent` (`en-GB` | `en-US`), optional audio metadata (`audioUrl`, `audioStorageMode`, `audioMimeType`, `audioDurationSec`), `isCustom == true`, and `items` (`1..500` maps with `en` `1..1000` chars, `vi` `0..1000` chars, and optional timing/speaker/cloze fields) are enforced on every write.
   - `createdAt` must equal `request.time` on creation and is immutable; `updatedAt` must equal `request.time` on create and update.
   - Single-document `get` on `/decks/{deckId}` is permitted for valid `deckId`s so students with a shared link can load their assigned deck; `list` is restricted strictly to `isAdmin()` or `resource.data.ownerId == request.auth.uid`.
   - `/decks/{deckId}/audioChunks/{chunkIndex}` stores up to 30 bounded (`<= 550KB`) base64 audio slices for short dictation lessons, requiring parent deck ownership (`isAdmin()` or parent `ownerId`) on write and `request.query.limit <= 30` on list.
3. **User Progress Isolation**:
   - `/users/{userId}` contains only non-PII learning state (`masteryMap`, `bestScores`, `hiddenBuiltInIds`, `direction`, `autoSpeak`) and is strictly readable and writable only by `isOwner(userId)` (verified email) or `isAdmin()`.
   - `userId` must match `{userId}` and `request.auth.uid` on create and remain immutable.
4. **Admin RBAC Isolation**:
   - `/admins/{userId}` can never be self-created or modified by non-admins; only bootstrapped/existing admins may read or manage admin markers.
5. **Classes & Student Members**:
   - `/classes/{classId}` is readable/listable/writable only by `isAdmin()` or `ownerId == request.auth.uid`.
   - `/students/{username}` enforces `^[a-z0-9_\-]+$` (1..64 chars), requires a valid existing `classId` via `exists()`, and prevents cross-user listing while allowing exact-username `get` for class entry verification.
6. **Student Deck Progress Tracking**:
   - `/deckProgress/{progressId}` binds `progressId == username + '__' + deckId + '__' + lastMode` (or legacy `username + '__' + deckId`), verifies an active student record exists via `exists()`/`get()`, binds `ownerId` and `classId` to the parent student record, enforces numeric bounds, and restricts `list`/`delete` to `isAdmin()` or `ownerId == request.auth.uid`.
7. **Class Leaderboard**:
   - `/classes/{classId}/leaderboard/{username}` binds `classId` in the subcollection path and requires `request.query.limit <= 100` on `list` so clients cannot enumerate other classes.
   - Contains only non-PII class display metrics (`username`, `displayName`, `className`, scores, and bounded `records` map <= 300 keys), enforces active student membership in `{classId}`, immutable `username`/`classId`/`ownerId`/`createdAt`, and restricts `delete` to `isAdmin()` or `ownerId == request.auth.uid`.

## 2. The "Dirty Dozen" Payloads
1. **Unauthenticated Deck Create**: Anonymous client attempts `setDoc('/decks/d1', validDeck)` -> `PERMISSION_DENIED`.
2. **Identity Spoofing on Deck Create**: Signed-in user `uidA` sets `ownerId: 'uidB'` -> `PERMISSION_DENIED`.
3. **Unverified Email Write**: Signed-in user with `email_verified: false` attempts deck create -> `PERMISSION_DENIED`.
4. **Ghost Field / Shadow Update**: Admin/owner sends `{ ...validDeck, isVerified: true }` -> `PERMISSION_DENIED` (`hasOnly` rejects unknown keys).
5. **ID Poisoning**: Client attempts `setDoc('/decks/' + 'a'.repeat(300), ...)` or invalid chars `../hack` -> `PERMISSION_DENIED`.
6. **Timestamp Tampering on Create**: Client sets `createdAt` to past date instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
7. **Immortal Field Mutation on Update**: Owner updates `createdAt` or `ownerId` -> `PERMISSION_DENIED`.
8. **Value Poisoning on Update**: Owner sends `items: []` or `title: 12345` or `title` > 200 chars -> `PERMISSION_DENIED`.
9. **Unauthorized Collection Scrape**: Non-admin signed-in user attempts `getDocs(collection(db, 'decks'))` without `where('ownerId', '==', uid)` -> `PERMISSION_DENIED`.
10. **Cross-User Progress Read/Write**: User `uidA` attempts `getDoc('/users/uidB')` or `setDoc('/users/uidB', ...)` -> `PERMISSION_DENIED`.
11. **Admin Email Spoof**: User with `email: 'minhnhu2610.NTMN@gmail.com'` and `email_verified: false` attempts admin delete on another user's deck -> `PERMISSION_DENIED`.
12. **Self-Assigned Admin Privilege Escalation**: Non-admin user attempts `setDoc('/admins/' + uid, { userId: uid, createdAt: serverTimestamp() })` -> `PERMISSION_DENIED`.
