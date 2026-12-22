---
name: sitcom-episode-authoring
description: Quy chuẩn biên kịch các tập sitcom tiếng Anh trong dự án Ms. Natalie English School. Sử dụng khi tạo tập mới, chỉnh sửa kịch bản hội thoại, thêm bộ Dictation sitcom hoặc kiểm tra độ khó ngầm A1–C1 và danh sách nhân vật mở khoá.
---

# Quy chuẩn biên kịch Sitcom · Ms. Natalie English School

## 1. Nguyên tắc bắt buộc: CEFR A1 → C1 chạy ngầm
- Mỗi tập phim bám theo `EPISODE_CEFR_MAP` và `EPISODE_LANGUAGE_BLUEPRINT` trong `src/data/cefrLevels.ts`.
- **Không bao giờ hiển thị** cấp độ (`A1–C1`, `CEFR`, `KET/PET/FCE/CAE`), mục tiêu ngữ pháp hay tốc độ gợi ý lên giao diện học sinh, tiêu đề hoặc phụ đề bài học.
- Gán `cefrLevel` trực tiếp trên object `VocabDeck` trong `src/data/flyersDecks.ts` để hệ thống tự động chỉnh nhịp phát âm (`defaultRate` / `slowRate`) ở tầng logic.

## 2. Mở khoá nhân vật theo tập (`unlockEpisode`)
Chỉ dùng nhân vật đã được mở khoá tính đến tập đó (`unlockEpisode <= số tập`):

| Tập | Cấp độ ngầm | Nhân vật được dùng thêm | Tổng số |
| --- | --- | --- | --- |
| 1 | A2 (A1–A2) | `msnhu`, `daniel`, `grace`, `oliver`, `sam` | 5 |
| 2 | A2 | `finn`, `claire` | 7 |
| 3 | B1 (A2–B1) | `leo`, `mason` | 9 |
| 4 | B1 | `emma`, `maya`, `chloe` | 12 |
| 5 | B2 (B1–B2) | `rose`, `carter` | 14 |
| 6 | C1 (B2–C1) | `hana`, `whitaker` | 16 |

## 3. Giữ cốt truyện liền mạch (Continuity bắt buộc)
Mọi tập phim phải nối thành **một mùa phim thống nhất**, không viết rời rạc:
- **Opening callback**: 1–2 câu mở đầu Tập `N` bắt buộc nhắc lại hệ quả hoặc chi tiết hài hước từ cuối Tập `N-1`.
- **Running gags**: Giữ nét tính cách quen thuộc (ví dụ: Oliver hay nhầm/quên đồ, Finn luôn cầm sổ tay ghi chép cẩn thận, Grace thích vẽ phác hoạ nhanh, Mr. Sam đúng lúc giải cứu).
- **Ending hook**: Câu cuối Tập `N` mở trực tiếp sự kiện hoặc bối cảnh cho Tập `N+1` theo `EPISODE_LANGUAGE_BLUEPRINT` (`openingCallback` / `endingHook`) trong `src/data/cefrLevels.ts`.
  - Tập 1 → Tập 2: Loa thông báo `pop quiz` & sổ tay được cứu → Ngày hội CLB sau bài kiểm tra.
  - Tập 2 → Tập 3: `Coach Mason` chọn cả nhóm chạy tiếp sức → Sân vận động (`Leo`, `Coach Mason`).
  - Tập 3 → Tập 4: Nhiệm vụ hậu cần/gây quỹ sau buổi tập → Khu chợ/mua sắm (`Emma`, `Maya`, `Chloe`).
  - Tập 4 → Tập 5: Nguyên liệu bí mật giao về căn-tin → Hậu trường bếp & phòng giáo viên (`Mrs. Rose`, `Carter`).
  - Tập 5 → Tập 6: Thư mời Ngày hội Khoa học liên trường → Phòng thí nghiệm & Hội trường (`Ms. Hana`, `Mr. Whitaker`).

## 4. Lồng ghép ngữ pháp, câu nói phổ biến & tiếng lóng tự nhiên
Mỗi tập gồm 14–18 câu thoại ngắn gọn, sinh động, diễn ra qua 2–3 bối cảnh trường học:
1. **Ngữ pháp tự nhiên**: Cài vào câu nói thật của nhân vật theo `grammarTargets` của tập đó (ví dụ Tập 1: Present Continuous, Past Simple, `Let's`; Tập 2: `be going to`, `V-ing`, so sánh hơn, `Why don't we / How about`).
2. **Câu giao tiếp đời thường & tiếng lóng thân thiện**: Ưu tiên cách nói tự nhiên Anh-Anh / quốc tế dễ dùng trong trường học, tránh từ thô tục hoặc tối nghĩa:
   - Tập 1: *Long time no see*, *running late*, *just in time*, *easy there*, *kick off*, *no way*, *my bad*, *saved the day*, *big hand*, *hang on*, *pop quiz*.
   - Tập 2: *totally down*, *give it a shot*, *not my cup of tea*, *fair enough*, *sounds like a plan*, *save me a spot*, *piece of cake*, *fingers crossed*, *nail it*, *wait a sec*.
   - Tập 3–6: Lấy trực tiếp từ `EPISODE_LANGUAGE_BLUEPRINT` trong `src/data/cefrLevels.ts`.
3. **Điểm chạm hài hước (Comedic beat)**: Mỗi tập nên có ít nhất 1 tình huống hiểu lầm/nhầm lẫn duyên dáng (ví dụ: Oliver mang nhầm balo, ký nhầm vào câu lạc bộ dắt chó).
4. **Dịch tiếng Việt tự nhiên**: Dịch đúng sắc thái khẩu ngữ, không dịch word-by-word khô cứng.
5. **Cloze Words**: Đưa chính các cụm giao tiếp/thành ngữ và từ khoá bối cảnh vào mảng `clozeWords` (1–2 cụm/câu).

## 5. Quy trình thêm tập mới vào codebase
1. Kiểm tra `src/data/cefrLevels.ts` (`EPISODE_CEFR_MAP` & `EPISODE_LANGUAGE_BLUEPRINT`).
2. Khai báo mảng `SITCOM_EP<N>_<SLUG>_ITEMS: VocabItem[]` trong `src/data/flyersDecks.ts`:
   - `id`: `ep<N>-1`, `ep<N>-2`, ...
   - `speaker`: Tên chuẩn khớp với `FIXED_CAST_LIST` / `SPEAKER_ALIAS_TO_ACTOR` (ví dụ `Ms. Natalie`, `Daniel`, `Grace`, `Oliver`, `Mr. Sam`, `Finn`, `Ms. Claire`...).
   - `en`, `vi`, `clozeWords`.
3. Thêm deck vào đầu mảng `DEFAULT_DECKS` với:
   - `id`: `sitcom-ep<N>-<slug>`
   - `title`: `Sitcom · Tập <N>: <Tên tiếng Việt>`
   - `subtitle`: Giới thiệu ngắn nhân vật & bối cảnh (**không** ghi nhãn CEFR).
   - `grade`: `Sitcom · Tập <N>`
   - `cefrLevel`: `'A1' | 'A2' | 'B1' | 'B2' | 'C1'` (chỉ chạy ngầm)
   - `deckType`: `'dictation'`
   - `accent`: `'en-GB'`
4. Cập nhật danh sách tập trong `README.md` nếu cần.
5. Chạy kiểm tra compile và lint đảm bảo 0 lỗi.
