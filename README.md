# Luyện từ vựng Flyers · Ms. Natalie English School

Ứng dụng học tiếng Anh tương tác kết hợp **nghe chép chính tả (Dictation)**, **điền từ (Cloze)**, **sắp xếp câu (Sentence Scramble)**, **thẻ từ vựng (Flashcards)** và **sitcom trường học 2D màu nước** với hệ thống 16 nhân vật và 18 bối cảnh.

## Điểm nổi bật

- **Sitcom nhiều tập mở khoá dần nhân vật**: Học sinh làm quen từ 5 nhân vật ở Tập 1 (`Ms. Natalie`, `Daniel`, `Grace`, `Oliver`, `Mr. Sam`) và mở khoá thêm qua các tập tiếp theo (`Tập 1 → Tập 6`).
- **Hệ thống CEFR A1 → C1 chạy ngầm**: Mọi bộ bài và tập sitcom đều được gắn cấp độ ngầm (`src/data/cefrLevels.ts`, `VocabDeck.cefrLevel`). Hệ thống tự động điều chỉnh nhịp độ phát âm (`defaultRate` / `slowRate`) và định hướng độ khó nội dung **mà không hiển thị nhãn, điểm CEFR hay lộ trình học thuật lên giao diện học sinh**.
- **Ngôn ngữ tự nhiên đời thường**: Mỗi tập phim khéo léo lồng ghép ngữ pháp trọng tâm, câu giao tiếp tự nhiên, thành ngữ và tiếng lóng thân thiện môi trường học đường (ví dụ: *Long time no see*, *running late*, *my bad*, *not my cup of tea*, *give it a shot*, *piece of cake*, *nailed it*).
- **16 nhân vật cố định & 18 bối cảnh màu nước**: Đồng bộ giọng đọc, biểu cảm, hành động, khẩu hình nhép môi và hiệu ứng thời tiết/thời gian theo từng ngữ cảnh.

## Các tập sitcom hiện có & mạch cốt truyện liền mạch

| Tập | ID | Tiêu đề | Nhân vật mở khoá | Bối cảnh chính | Mạch nối sang tập sau |
| --- | --- | --- | --- | --- | --- |
| Tập 1 | `sitcom-ep1-opening-day` | Ngày Khai Giảng Đáng Nhớ | Ms. Natalie, Daniel, Grace, Oliver, Mr. Sam | `school_gate` → `campus` → `auditorium` | Loa thông báo bài pop quiz ngày mai |
| Tập 2 | `sitcom-ep2-club-fair` | Ngày Hội Câu Lạc Bộ | + Finn, Ms. Claire | `campus` → `hobbies` | Coach Mason chọn cả nhóm chạy tiếp sức ngày mai (Tập 3) |
| Tập 3 | `sitcom-ep3-relay-race` | Đường Đua Tiếp Sức Bất Đắc Dĩ | + Leo, Coach Mason | `sports` | Emma, Maya & Chloe nhờ phụ đi chợ gây quỹ ngày mai (Tập 4) |
| Tập 4 | `sitcom-ep4-fundraiser-market` | Chuyến Đi Chợ Gây Quỹ | + Emma, Maya, Chloe | `market` | Giao nguyên liệu bí mật & vịt cao su cho Mrs. Rose ở căn-tin (Tập 5) |
| Tập 5 | `sitcom-ep5-canteen-secret` | Bí Mật Giờ Ăn Trưa | + Mrs. Rose, Mr. Carter | `canteen` → `staffroom` | Nhận thư mời Ngày hội Khoa học từ Ms. Hana & Mr. Whitaker (Tập 6) |
| Tập 6 | `sitcom-ep6-science-fair` | Ngày Hội Khoa Học & Hoàng Hôn Sân Thượng | + Ms. Hana, Mr. Whitaker (đủ 16/16) | `science_lab` → `rooftop` | Khép lại Mùa 1 tại sân thượng hoàng hôn & mở hướng Mùa 2 |

**Bộ từ vựng đi kèm Mùa 1 (84 từ, cụm giao tiếp & thành ngữ có IPA + ví dụ song ngữ)**:
- Tập 1: `sitcom-ep1-vocab` (14 mục)
- Tập 2: `sitcom-ep2-vocab` (14 mục)
- Tập 3: `sitcom-ep3-vocab` (14 mục)
- Tập 4: `sitcom-ep4-vocab` (14 mục)
- Tập 5: `sitcom-ep5-vocab` (14 mục)
- Tập 6: `sitcom-ep6-vocab` (14 mục)

**Chuỗi nối tiếp Mùa 1 (Tập 1 → Tập 6)**: Ngày khai giảng & pop quiz → Ngày hội CLB & poster áp phích → Giải chạy tiếp sức (`Leo`, `Coach Mason`) → Mua sắm/hậu cần gây quỹ (`Emma`, `Maya`, `Chloe`) → Bữa ăn & chuyện hậu trường căn-tin (`Mrs. Rose`, `Carter`) → Ngày hội Khoa học & hoàng hôn sân thượng (`Ms. Hana`, `Mr. Whitaker`).

## Lộ trình mở khoá nhân vật (Mùa 1)

- **Tập 1 (5)**: `msnhu`, `daniel`, `grace`, `oliver`, `sam`
- **Tập 2 (+2)**: `finn`, `claire`
- **Tập 3 (+2)**: `leo`, `mason`
- **Tập 4 (+3)**: `emma`, `maya`, `chloe`
- **Tập 5 (+2)**: `rose`, `carter`
- **Tập 6 (+2)**: `hana`, `whitaker`

## Cấu trúc chính

- `src/data/cefrLevels.ts` — Cấu hình cấp độ A1 → C1, tốc độ đọc ngầm và `EPISODE_LANGUAGE_BLUEPRINT` (ngữ pháp, câu nói phổ biến, idioms/slang cho Tập 1–6).
- `src/data/flyersDecks.ts` — Các bộ từ vựng, bài nghe Dictation và kịch bản sitcom (`SITCOM_EP1_OPENING_DAY_ITEMS`, `SITCOM_EP2_CLUB_FAIR_ITEMS`, ...).
- `src/data/castActors.ts` — Hồ sơ 16 nhân vật cố định (`unlockEpisode`, tính cách, ảnh chân dung, hành động đặc trưng).
- `src/data/sceneDirector.ts` — 18 bối cảnh màu nước, preset kịch bản và tự động nhận diện bối cảnh theo nội dung câu thoại.
- `src/utils/characterVoices.ts` — Hồ sơ giọng đọc và ánh xạ tên nhân vật.
- `src/components/DictationPassageQuiz.tsx` & `src/components/SentenceScrambleQuiz.tsx` — Tự động áp dụng `defaultRate` ngầm theo cấp độ của bài học.
- `src/components/CastShowcasePanel.tsx` — Thư viện diễn viên, bối cảnh và xem trước lộ trình mở khoá nhân vật.
- `.agents/skills/sitcom-episode-authoring/SKILL.md` — Quy chuẩn biên kịch tập sitcom mới.

## Chạy & kiểm tra dự án

- Môi trường chạy trên cổng `3000` (`server.ts` Express + Vite dev middleware).
- Biến môi trường mẫu xem tại `.env.example`.
- Kiểm tra trước khi phát hành: `npm run lint` và `npm run build`.
