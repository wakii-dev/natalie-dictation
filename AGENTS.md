# AGENTS.md — Quy tắc phát triển dự án

## 1. Tổng quan ứng dụng
- **Tên dự án**: Luyện từ vựng Flyers · Ms. Natalie English School
- **Stack**: React 19 + TypeScript + Vite + Tailwind CSS + Express (`server.ts`, port `3000`).
- **Ngôn ngữ giao tiếp**: Luôn ưu tiên tiếng Việt khi trao đổi với người dùng; câu thoại sitcom viết song ngữ Anh (chuẩn Anh-Anh / quốc tế tự nhiên) – Việt.

## 2. Nguyên tắc cốt lõi (BẮT BUỘC GIỮ)

### A. Hệ thống tiếng Anh CEFR (A1 → C1) CHẠY NGẦM
- Mọi bộ bài (`VocabDeck`) và tập sitcom đều được gắn cấp độ ngầm qua `cefrLevel?: 'A1' | 'A2' | 'B1' | 'B2' | 'C1'` và định nghĩa trong `src/data/cefrLevels.ts`.
- **TUYỆT ĐỐI KHÔNG** hiển thị nhãn `CEFR`, `A1/A2/B1/B2/C1`, tag Cambridge (`Starters/Flyers/KET/PET/FCE/CAE`), số lượng từ mục tiêu, khung ngữ pháp hay thẻ lộ trình CEFR lên giao diện học sinh, thanh bên (`ControlSidebar`), `CastShowcasePanel` hoặc thẻ bài trong `AdminPage`.
- Tác dụng của `cefrLevel` phải chạy ngầm ở tầng logic:
  - Điều chỉnh tốc độ phát âm mặc định (`defaultRate` & `slowRate`) trong `src/App.tsx` → `DictationPassageQuiz` / `SentenceScrambleQuiz` thông qua `getCefrMeta(inferDeckCefrLevel(activeDeck)).recommendedRate`.
  - Định hướng độ dài câu, cấu trúc ngữ pháp, cụm từ giao tiếp và idioms/slang trong `EPISODE_LANGUAGE_BLUEPRINT` khi viết tập mới.

### B. Khéo léo lồng ngữ pháp, câu nói phổ biến & tiếng lóng vào từng tập
- Không liệt kê bài giảng ngữ pháp khô khan; lồng trực tiếp vào tình huống hài hước, tự nhiên theo đúng tính cách nhân vật.
- Ưu tiên tiếng lóng / thành ngữ thân thiện học đường (Anh-Anh & quốc tế phổ biến):
  - **Tập 1 (A1–A2)**: *Long time no see*, *running late*, *just in time*, *easy there*, *kick off*, *no way*, *my bad*, *saved the day*, *big hand*, *hang on*, *pop quiz*.
  - **Tập 2 (A2)**: *What's up?*, *totally down*, *give it a shot*, *not my cup of tea*, *fair enough*, *sounds like a plan*, *save me a spot*, *piece of cake*, *fingers crossed*, *nail it*, *by the way*, *cheer up*.
  - **Tập 3–6 (B1 → C1)**: Xem `EPISODE_LANGUAGE_BLUEPRINT` trong `src/data/cefrLevels.ts`.
- Chọn `clozeWords` trúng chính những cụm từ giao tiếp/thành ngữ này để học sinh ghi nhớ qua Dictation & Cloze.

### C. Cốt truyện liền mạch giữa các tập (BẮT BUỘC)
- Các tập sitcom **không được rời rạc độc lập**; tập sau phải trực tiếp nối tiếp tình huống, sự kiện hoặc câu móc (hook) ở cuối tập trước.
- Đầu tập `N`: ít nhất 1–2 câu thoại mở màn nhắc lại (callback) chi tiết/running gag từ tập `N-1` (ví dụ: Tập 2 mở đầu bằng việc vượt qua bài `pop quiz` và chuyện `Mr. Sam` cứu sổ tay Oliver từ Tập 1).
- Cuối tập `N`: kết thúc bằng một hook tự nhiên dẫn sang bối cảnh & nhân vật mới của tập `N+1` (ví dụ: cuối Tập 2 báo tin `Coach Mason` chọn cả nhóm chạy tiếp sức ngày mai để mở sang Tập 3).
- Tra cứu mạch nối chuẩn của Mùa 1 trong `EPISODE_LANGUAGE_BLUEPRINT` (`openingCallback` / `endingHook`) tại `src/data/cefrLevels.ts`.

### D. Mở khoá nhân vật dần theo tập (`unlockEpisode`)
- Giữ nguyên thứ tự `unlockEpisode` trong `src/data/castActors.ts` để học sinh không bị quá tải thông tin:
  - Tập 1: `msnhu`, `daniel`, `grace`, `oliver`, `sam` (5)
  - Tập 2: `+ finn`, `claire` (7)
  - Tập 3: `+ leo`, `mason` (9)
  - Tập 4: `+ emma`, `maya`, `chloe` (12)
  - Tập 5: `+ rose`, `carter` (14)
  - Tập 6: `+ hana`, `whitaker` (16)
- Trong kịch bản Tập `N`, chỉ sử dụng nhân vật có `unlockEpisode <= N`.

### E. Bối cảnh & tài nguyên 2D
- Có 18 bối cảnh màu nước trong `src/data/sceneDirector.ts` và 16 nhân vật trong `src/data/castActors.ts`.
- Khi thêm `SceneId` mới, bắt buộc cập nhật đủ các bảng ánh xạ trong: `sceneDirector.ts`, `SceneLivingWorld.tsx`, `SceneWeatherLayer.tsx`, `SceneTimeOfDayLayer.tsx`, `HomeLandingPage.tsx`, và `DictationCartoonStage.tsx` (`SCENE_LIGHTING`, `SCENE_BLOCKING`).
- Khi thêm nhân vật mới, cập nhật đủ: `castActors.ts`, `characterVoices.ts`, `CastShowcasePanel.tsx` (`DEFAULT_ACTOR_STAGE_SCENE`).

### E. Skill nội bộ
- Khi viết hoặc chỉnh sửa tập sitcom, đọc thêm `.agents/skills/sitcom-episode-authoring/SKILL.md`.

### F. Kiểm tra & an toàn
- Không chỉnh sửa `firebase-applet-config.json` nếu người dùng không yêu cầu.
- Sau khi sửa code, luôn chạy đồng thời build (`npm run build`) và lint/typecheck (`npm run lint`) để đảm bảo 0 lỗi.
- Giữ UI sạch sẽ, đúng thiết kế Tailwind CSS hiện có; tránh thêm thông số kỹ thuật hay badge thừa.
