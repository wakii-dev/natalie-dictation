import { type SceneId } from './sceneDirector';

export interface GrammarStructureRow {
  label: string;
  formula: string;
  exampleEn: string;
  exampleVi: string;
  badgeClass: string;
}

export interface GrammarRuleItem {
  heading: string;
  detailVi: string;
  sample: string;
}

export interface GrammarTableData {
  title: string;
  columns: [string, string, string];
  rows: Array<[string, string, string]>;
}

export interface GrammarMistakePair {
  wrong: string;
  right: string;
  whyVi: string;
}

export interface GrammarExample {
  speaker: string;
  en: string;
  highlight: string;
  vi: string;
}

export interface GrammarQuizQuestion {
  id: string;
  questionVi: string;
  sentence: string;
  options: string[];
  correctIndex: number;
  explanationVi: string;
}

export interface EpisodeGrammarLesson {
  ep: number;
  season: 1 | 2;
  cambridgeStage: string;
  episodeDeckId: string;
  vocabDeckId: string;
  sceneId: SceneId;
  title: string;
  topicName: string;
  summary: string;
  stickerClass: string;
  whenToUseVi: string;
  goldenTipVi: string;
  structures: GrammarStructureRow[];
  rulesTitle: string;
  rules: GrammarRuleItem[];
  table: GrammarTableData;
  commonMistakes: GrammarMistakePair[];
  dialogueExamples: GrammarExample[];
  quiz: GrammarQuizQuestion[];
}

export const SEASON_1_GRAMMAR_LESSONS: EpisodeGrammarLesson[] = [
  {
    ep: 1,
    season: 1,
    cambridgeStage: 'Cambridge Starters',
    episodeDeckId: 'sitcom-ep1-opening-day',
    vocabDeckId: 'sitcom-ep1-vocab',
    sceneId: 'school_gate',
    title: 'Ngữ pháp Tập 1 · Ngày Khai Giảng & Chiếc Cặp Lạ',
    topicName: 'Động từ “to be” (am / is / are)',
    summary:
      'Một chủ điểm duy nhất thật vững: dùng am / is / are để chào hỏi, giới thiệu tên, mô tả đồ vật học tập và hỏi đáp số ít – số nhiều trong lớp học.',
    stickerClass: 'bg-[#DFF6F3] text-[#0B7A6F]',
    whenToUseVi:
      'Động từ "to be" (thì / là / ở) là nền tảng đầu tiên của Cambridge Starters. Ta dùng nó khi tự giới thiệu mình là ai, đồ vật có màu gì, ở đâu, hay mình đến sớm hay trễ.',
    goldenTipVi:
      'Bí kíp 3 giây: I đi với AM · he / she / it / 1 đồ vật đi với IS · you / we / they / từ 2 đồ vật trở lên đi với ARE!',
    structures: [
      {
        label: 'Khẳng định (+)',
        formula: 'S + am / is / are + ...',
        exampleEn: 'I am Daniel. My schoolbag is very big today.',
        exampleVi: 'Mình là Daniel. Cặp sách của mình hôm nay rất to.',
        badgeClass: 'bg-[#DFF6F3] text-[#0B7A6F]',
      },
      {
        label: 'Phủ định (−)',
        formula: 'S + am not / isn’t / aren’t + ...',
        exampleEn: 'This is not my schoolbag—it is my picnic bag!',
        exampleVi: 'Đây không phải cặp sách—đây là túi dã ngoại của mình!',
        badgeClass: 'bg-[#FFE3EE] text-[#C22568]',
      },
      {
        label: 'Nghi vấn (?)',
        formula: 'Am / Is / Are + S + ...?',
        exampleEn: 'Is this blue notebook yours? — Yes, it is!',
        exampleVi: 'Quyển sổ xanh này có phải của cháu không? — Đúng rồi ạ!',
        badgeClass: 'bg-[#E4F5FF] text-[#07539B]',
      },
    ],
    rulesTitle: '4 quy tắc vàng với động từ “to be”',
    rules: [
      {
        heading: '1. Ghép đúng chủ ngữ với am / is / are',
        detailVi: 'Mỗi nhóm chủ ngữ chỉ có đúng một dạng "to be" đi kèm.',
        sample: 'I am · He/She/It is · You/We/They are',
      },
      {
        heading: '2. Phân biệt “There is” và “There are”',
        detailVi: 'Khi muốn nói "có một thứ gì" ta dùng There is; khi có từ hai thứ trở lên ta dùng There are.',
        sample: 'There is an orange. · Two green socks are inside.',
      },
      {
        heading: '3. Hỏi đáp ngắn thật tự nhiên',
        detailVi: 'Trong câu trả lời ngắn khẳng định KHÔNG viết tắt (Yes, it is — không nói Yes, it’s!).',
        sample: 'Is this my classroom? — No, it isn’t. / Yes, it is.',
      },
      {
        heading: '4. Vị trí với câu hỏi “Where ...?”',
        detailVi: 'Đặt từ để hỏi "Where" ở đầu câu, rồi đảo "is / are" ra trước đồ vật.',
        sample: 'Where are your pencil, your ruler, and your eraser?',
      },
    ],
    table: {
      title: 'Bảng chia động từ “to be” nhanh nhất',
      columns: ['Chủ ngữ', 'Khẳng định / Viết tắt', 'Phủ định'],
      rows: [
        ['I', 'am (I’m)', 'am not (I’m not)'],
        ['He / She / It / 1 vật', 'is (he’s, it’s)', 'is not (isn’t)'],
        ['You / We / They / ≥2 vật', 'are (you’re, we’re)', 'are not (aren’t)'],
        ['Giới thiệu “có...”', 'There is / There are', 'There isn’t / There aren’t'],
      ],
    },
    commonMistakes: [
      {
        wrong: 'Where is your pencil, ruler, and eraser?',
        right: 'Where are your pencil, your ruler, and your eraser?',
        whyVi: 'Có 3 đồ vật (số nhiều) nên bắt buộc dùng "are", không dùng "is".',
      },
      {
        wrong: 'They is on my desk at home.',
        right: 'They are on my desk at home.',
        whyVi: 'Chủ ngữ "They" luôn đi kèm động từ "are".',
      },
      {
        wrong: 'Is this notebook yours? — Yes, it’s.',
        right: 'Is this notebook yours? — Yes, it is.',
        whyVi: 'Câu trả lời ngắn khẳng định luôn viết đầy đủ "it is".',
      },
    ],
    dialogueExamples: [
      {
        speaker: 'Oliver',
        en: 'Good morning! Sorry, I am late! Is this my classroom?',
        highlight: 'I am late! Is this',
        vi: 'Chào buổi sáng! Xin lỗi, mình tới trễ! Đây có phải lớp học của mình không?',
      },
      {
        speaker: 'Mr. Sam',
        en: 'No, Oliver! You are early. The gate is open and the clock is right there.',
        highlight: 'You are early',
        vi: 'Không đâu Oliver! Cháu tới sớm lắm. Cổng mở rồi và đồng hồ ở ngay kia kìa.',
      },
      {
        speaker: 'Oliver',
        en: 'They are on my desk at home! This is not my schoolbag—it is my picnic bag!',
        highlight: 'They are',
        vi: 'Chúng đang ở trên bàn ở nhà rồi! Đây không phải cặp sách—đây là túi dã ngoại của mình!',
      },
      {
        speaker: 'Mr. Sam',
        en: 'Wait a minute! Is this blue notebook yours? It is next to the school gate.',
        highlight: 'Is this blue notebook',
        vi: 'Khoan đã nào! Quyển sổ xanh này có phải của cháu không? Nó ở ngay cạnh cổng trường đấy.',
      },
    ],
    quiz: [
      {
        id: 'ep1-q1',
        questionVi: 'Chọn dạng đúng của “to be” với chủ ngữ “I”:',
        sentence: 'Hello! I _____ Daniel. Welcome to our school!',
        options: ['am', 'is', 'are', 'be'],
        correctIndex: 0,
        explanationVi: 'Chủ ngữ "I" luôn đi với "am".',
      },
      {
        id: 'ep1-q2',
        questionVi: 'Hoàn thành câu hỏi với nhiều đồ vật:',
        sentence: 'Where _____ your pencil, your ruler, and your eraser?',
        options: ['am', 'is', 'are', 'be'],
        correctIndex: 2,
        explanationVi: 'Có ba món đồ (số nhiều) nên phải dùng "are".',
      },
      {
        id: 'ep1-q3',
        questionVi: 'Chọn câu trả lời ngắn đúng:',
        sentence: 'Is this blue notebook yours? — Yes, _____.',
        options: ['it are', 'it’s', 'it is', 'is it'],
        correctIndex: 2,
        explanationVi: 'Câu trả lời ngắn khẳng định không được viết tắt: Yes, it is.',
      },
      {
        id: 'ep1-q4',
        questionVi: 'Chọn dạng phủ định đúng:',
        sentence: 'This _____ my schoolbag—it is my picnic bag!',
        options: ['aren’t', 'am not', 'is not', 'not is'],
        correctIndex: 2,
        explanationVi: 'Chủ ngữ số ít "This" đi với phủ định "is not" (isn’t).',
      },
      {
        id: 'ep1-q5',
        questionVi: 'Hoàn thành câu giới thiệu một đồ vật:',
        sentence: 'Look! _____ an orange and two green socks inside!',
        options: ['There are', 'There is', 'They is', 'It are'],
        correctIndex: 1,
        explanationVi: 'Danh từ đứng ngay sau là "an orange" (số ít) nên dùng "There is".',
      },
    ],
  },
  {
    ep: 2,
    season: 1,
    cambridgeStage: 'Cambridge Starters',
    episodeDeckId: 'sitcom-ep2-club-fair',
    vocabDeckId: 'sitcom-ep2-vocab',
    sceneId: 'hobbies',
    title: 'Ngữ pháp Tập 2 · Ngày Hội Câu Lạc Bộ Tài Năng',
    topicName: 'Động từ khuyết thiếu “can / can’t” (Khả năng)',
    summary:
      'Một chủ điểm duy nhất dễ nhớ: dùng can / can’t để khoe tài năng, nói điều mình làm được hay chưa làm được và hỏi khả năng bạn bè ở các câu lạc bộ.',
    stickerClass: 'bg-[#FFF3CC] text-[#8A6A00]',
    whenToUseVi:
      'Trong Cambridge Starters, "can" được dùng rất nhiều khi nói về sở thích, âm nhạc, vẽ tranh, bơi lội và hỏi "Cậu biết làm ... không?".',
    goldenTipVi:
      'Quy tắc vàng siêu nhẹ: sau CAN và CAN’T, động từ luôn giữ NGUYÊN MẪU — KHÔNG thêm -s, KHÔNG thêm -ing, KHÔNG thêm "to" (she can paint, không nói she cans paints hay she can to paint!).',
    structures: [
      {
        label: 'Khẳng định (+)',
        formula: 'S + can + V nguyên mẫu',
        exampleEn: 'I can paint flowers and cute cats!',
        exampleVi: 'Em có thể vẽ hoa và những chú mèo dễ thương!',
        badgeClass: 'bg-[#DFF6F3] text-[#0B7A6F]',
      },
      {
        label: 'Phủ định (−)',
        formula: 'S + cannot / can’t + V nguyên mẫu',
        exampleEn: 'I can’t sing on a big stage!',
        exampleVi: 'Mình không thể hát trên sân khấu lớn được đâu!',
        badgeClass: 'bg-[#FFE3EE] text-[#C22568]',
      },
      {
        label: 'Nghi vấn (?)',
        formula: 'Can + S + V nguyên mẫu?',
        exampleEn: 'Can you play the guitar or the piano?',
        exampleVi: 'Cậu có biết chơi đàn ghi-ta hay piano không?',
        badgeClass: 'bg-[#E4F5FF] text-[#07539B]',
      },
    ],
    rulesTitle: '4 quy tắc sử dụng “can / can’t” không bao giờ sai',
    rules: [
      {
        heading: '1. Giống hệt nhau với MỌI chủ ngữ',
        detailVi: 'Dù là I, you, he, she, we hay they thì đều dùng đúng một chữ "can" hoặc "can’t".',
        sample: 'I can draw. · She can draw. · They can draw.',
      },
      {
        heading: '2. Không bao giờ thêm “to” sau can',
        detailVi: 'Đi thẳng từ can tới động từ hành động.',
        sample: 'Đúng: I can swim. | Sai: I can to swim.',
      },
      {
        heading: '3. Phân biệt cách viết phủ định',
        detailVi: 'Trong văn nói dùng "can’t"; trong văn viết trang trọng ghép liền thành một từ "cannot".',
        sample: 'cannot paint = can’t paint',
      },
      {
        heading: '4. Trả lời ngắn bằng can / can’t',
        detailVi: 'Câu hỏi bắt đầu bằng "Can...?" luôn trả lời "Yes, S can." hoặc "No, S can’t.".',
        sample: 'Can I swim? — Yes, I can!',
      },
    ],
    table: {
      title: 'Các tài năng trong Ngày Hội CLB Tập 2',
      columns: ['Cụm động từ', 'Nghĩa', 'Câu mẫu với can / can’t'],
      rows: [
        ['paint / draw', 'vẽ màu / vẽ nét', 'I can draw, but I can’t paint well.'],
        ['play the guitar', 'chơi đàn ghi-ta', 'Daniel can play the guitar a little.'],
        ['play chess', 'chơi cờ vua', 'Can you play chess with Finn?'],
        ['take photos', 'chụp ảnh', 'Finn can take cool photos.'],
        ['sing / dance', 'hát / nhảy', 'Can you sing in our school band?'],
      ],
    },
    commonMistakes: [
      {
        wrong: 'She cans paint beautiful flowers.',
        right: 'She can paint beautiful flowers.',
        whyVi: '"can" không bao giờ thêm -s dù chủ ngữ là he/she/it.',
      },
      {
        wrong: 'I can to play the guitar.',
        right: 'I can play the guitar.',
        whyVi: 'Sau "can" không dùng "to", luôn là động từ nguyên mẫu.',
      },
      {
        wrong: 'Does he can swim?',
        right: 'Can he swim?',
        whyVi: 'Không mượn do/does khi đặt câu hỏi với "can"; đảo thẳng "Can" ra đầu câu.',
      },
    ],
    dialogueExamples: [
      {
        speaker: 'Finn',
        en: 'Hi! I am Finn. I can take cool photos with my small black camera.',
        highlight: 'can take',
        vi: 'Chào nhé! Mình là Finn. Mình có thể chụp những bức ảnh rất ngầu bằng máy ảnh đen.',
      },
      {
        speaker: 'Oliver',
        en: 'Can I draw a funny picture too? I cannot paint very well, but I can draw!',
        highlight: 'Can I draw ... cannot paint',
        vi: 'Mình có thể vẽ một bức tranh hài hước không? Mình tô màu chưa giỏi nhưng vẽ nét được!',
      },
      {
        speaker: 'Daniel',
        en: 'I can play the guitar a little, but I cannot play the piano at all!',
        highlight: 'can play ... cannot play',
        vi: 'Mình chơi ghi-ta được một chút, nhưng không biết chơi piano chút nào cả!',
      },
      {
        speaker: 'Oliver',
        en: 'Hmm, I can sing in the shower, but I can’t sing on a big stage!',
        highlight: 'can sing ... can’t sing',
        vi: 'Ừm, mình hát trong phòng tắm thì được, chứ không hát trên sân khấu lớn được đâu!',
      },
    ],
    quiz: [
      {
        id: 'ep2-q1',
        questionVi: 'Chọn động từ đúng sau “can”:',
        sentence: 'Grace can _____ bright yellow flowers and cute cats.',
        options: ['paints', 'to paint', 'paint', 'painting'],
        correctIndex: 2,
        explanationVi: 'Sau "can" luôn dùng động từ nguyên mẫu không "to", không "-s".',
      },
      {
        id: 'ep2-q2',
        questionVi: 'Chọn câu hỏi đúng với “can”:',
        sentence: '_____ you play chess with your friends after school?',
        options: ['Do can', 'Can', 'Are can', 'Cans'],
        correctIndex: 1,
        explanationVi: 'Chỉ cần đưa "Can" lên đầu câu để đặt câu hỏi khả năng.',
      },
      {
        id: 'ep2-q3',
        questionVi: 'Chọn dạng phủ định đúng:',
        sentence: 'Daniel likes music, but he _____ play the piano.',
        options: ['don’t can', 'can’t to', 'can’t', 'isn’t can'],
        correctIndex: 2,
        explanationVi: 'Phủ định của "can" là "can’t" hoặc "cannot".',
      },
      {
        id: 'ep2-q4',
        questionVi: 'Hoàn thành câu trả lời ngắn:',
        sentence: 'Can I swim? — Yes, I _____.',
        options: ['am', 'do', 'can', 'swimming'],
        correctIndex: 2,
        explanationVi: 'Câu hỏi bắt đầu bằng "Can" thì trả lời ngắn bằng "can".',
      },
      {
        id: 'ep2-q5',
        questionVi: 'Chọn câu ĐÚNG ngữ pháp:',
        sentence: 'Chọn câu diễn tả khả năng chính xác:',
        options: [
          'Finn cans take cool photos.',
          'Finn can taking cool photos.',
          'Finn can to take cool photos.',
          'Finn can take cool photos.',
        ],
        correctIndex: 3,
        explanationVi: 'Công thức chuẩn: S + can + V nguyên mẫu.',
      },
    ],
  },
  {
    ep: 3,
    season: 1,
    cambridgeStage: 'Cambridge Starters',
    episodeDeckId: 'sitcom-ep3-relay-race',
    vocabDeckId: 'sitcom-ep3-vocab',
    sceneId: 'sports',
    title: 'Ngữ pháp Tập 3 · Trận Đua Tiếp Sức Sân Trường',
    topicName: 'Thì Hiện tại tiếp diễn (Present Continuous)',
    summary:
      'Một chủ điểm cực vui cho ngày hội thể thao: nói về hành động ĐANG xảy ra ngay lúc này với am / is / are + V-ing.',
    stickerClass: 'bg-[#E4F5FF] text-[#07539B]',
    whenToUseVi:
      'Dùng thì Hiện tại tiếp diễn khi tường thuật lại việc đang diễn ra ngay trước mắt ("right now", "Look!", "today"): Daniel đang chạy, Grace đang vẽ băng-rôn, thầy Mason đang thổi còi.',
    goldenTipVi:
      'Đừng bao giờ quên "một nửa" của công thức: phải có ĐỦ CẢ HAI phần [am/is/are] + [V-ing]. Nói "Daniel running" là thiếu "is" mất rồi!',
    structures: [
      {
        label: 'Khẳng định (+)',
        formula: 'S + am / is / are + V-ing',
        exampleEn: 'Look—Daniel is running super fast down the track!',
        exampleVi: 'Nhìn kìa—Daniel đang chạy cực nhanh trên đường chạy!',
        badgeClass: 'bg-[#DFF6F3] text-[#0B7A6F]',
      },
      {
        label: 'Phủ định (−)',
        formula: 'S + am not / isn’t / aren’t + V-ing',
        exampleEn: 'I am not kicking a football—I am tripping over my shoe!',
        exampleVi: 'Mình đâu có đang đá bóng—mình đang vấp phải giày mình nè!',
        badgeClass: 'bg-[#FFE3EE] text-[#C22568]',
      },
      {
        label: 'Nghi vấn (?)',
        formula: '(Wh-) + am / is / are + S + V-ing?',
        exampleEn: 'What are you doing right now?',
        exampleVi: 'Cậu đang làm gì ngay lúc này thế?',
        badgeClass: 'bg-[#E4F5FF] text-[#07539B]',
      },
    ],
    rulesTitle: 'Quy tắc thêm -ing & dấu hiệu nhận biết',
    rules: [
      {
        heading: '1. Thêm -ing bình thường',
        detailVi: 'Phần lớn động từ chỉ việc nối thêm đuôi -ing vào cuối.',
        sample: 'jump → jumping · catch → catching · cheer → cheering',
      },
      {
        heading: '2. Động từ tận cùng -e câm',
        detailVi: 'Bỏ chữ -e cuối rồi mới thêm -ing.',
        sample: 'take → taking · smile → smiling · bounce → bouncing',
      },
      {
        heading: '3. Động từ ngắn (1 nguyên âm + 1 phụ âm)',
        detailVi: 'Gấp đôi phụ âm cuối trước khi thêm -ing.',
        sample: 'run → running · clap → clapping · sit → sitting',
      },
      {
        heading: '4. Dấu hiệu “ngay lúc này”',
        detailVi: 'Khi thấy "Look!", "Listen!", "now", "right now", ta chia Hiện tại tiếp diễn.',
        sample: 'Look! Everyone is smiling today!',
      },
    ],
    table: {
      title: 'Bảng động từ thể thao chia -ing trong Tập 3',
      columns: ['Nguyên mẫu', 'Dạng V-ing', 'Quy tắc chính tả'],
      rows: [
        ['run', 'running', 'Gấp đôi chữ n + ing'],
        ['smile', 'smiling', 'Bỏ -e rồi thêm ing'],
        ['take', 'taking', 'Bỏ -e rồi thêm ing'],
        ['pass / catch', 'passing / catching', 'Thêm -ing trực tiếp'],
        ['clap', 'clapping', 'Gấp đôi chữ p + ing'],
      ],
    },
    commonMistakes: [
      {
        wrong: 'Daniel running super fast!',
        right: 'Daniel is running super fast!',
        whyVi: 'Thiếu trợ động từ "is" trước "running" là sai cấu trúc Hiện tại tiếp diễn.',
      },
      {
        wrong: 'I am takeing photos of the race.',
        right: 'I am taking photos of the race.',
        whyVi: 'Phải bỏ chữ -e cuối của "take" trước khi thêm -ing.',
      },
      {
        wrong: 'Look! Our friends is cheering.',
        right: 'Look! Our friends are cheering.',
        whyVi: 'Chủ ngữ số nhiều "Our friends" đi với "are", không đi với "is".',
      },
    ],
    dialogueExamples: [
      {
        speaker: 'Leo',
        en: 'Hi! I am Leo. Coach Mason is blowing his whistle—it is time for the race!',
        highlight: 'is blowing',
        vi: 'Chào nhé! Mình là Leo. Thầy Mason đang thổi còi rồi—tới giờ thi chạy tiếp sức rồi!',
      },
      {
        speaker: 'Finn',
        en: 'Now Daniel is passing the baton to Leo! Leo is catching it cleanly!',
        highlight: 'is passing ... is catching',
        vi: 'Giờ Daniel đang chuyền gậy cho Leo! Leo đang bắt được gọn gàng rồi!',
      },
      {
        speaker: 'Oliver',
        en: 'Oh no! I am not kicking a football—I am tripping over my own shoe!',
        highlight: 'am not kicking ... am tripping',
        vi: 'Ôi không! Mình đâu có đang đá bóng—mình đang vấp phải chính chiếc giày của mình nè!',
      },
      {
        speaker: 'Leo',
        en: 'Keep going, Oliver! Look—our friends are cheering and clapping for you!',
        highlight: 'are cheering and clapping',
        vi: 'Cố lên Oliver! Nhìn kìa—các bạn đang cổ vũ và vỗ tay cho cậu đấy!',
      },
    ],
    quiz: [
      {
        id: 'ep3-q1',
        questionVi: 'Chọn dạng đúng cho hành động đang diễn ra:',
        sentence: 'Look! Daniel _____ super fast down the track!',
        options: ['run', 'running', 'is running', 'are running'],
        correctIndex: 2,
        explanationVi: 'Chủ ngữ số ít "Daniel" + "is" + V-ing (gấp đôi n): is running.',
      },
      {
        id: 'ep3-q2',
        questionVi: 'Hoàn thành câu hỏi Hiện tại tiếp diễn:',
        sentence: 'What _____ you doing right now, Leo?',
        options: ['do', 'is', 'am', 'are'],
        correctIndex: 3,
        explanationVi: 'Chủ ngữ "you" đi với "are": What are you doing...?',
      },
      {
        id: 'ep3-q3',
        questionVi: 'Chọn từ viết đúng chính tả -ing:',
        sentence: 'Finn is _____ cool photos of the relay race.',
        options: ['takeing', 'taking', 'takking', 'takes'],
        correctIndex: 1,
        explanationVi: 'Bỏ -e cuối của "take" trước khi thêm -ing → taking.',
      },
      {
        id: 'ep3-q4',
        questionVi: 'Điền dạng phủ định đúng:',
        sentence: 'I _____ kicking a football right now.',
        options: ['not', 'am not', 'don’t', 'isn’t'],
        correctIndex: 1,
        explanationVi: 'Phủ định với "I" trong Hiện tại tiếp diễn là "am not + V-ing".',
      },
      {
        id: 'ep3-q5',
        questionVi: 'Chọn động từ “be” đúng cho chủ ngữ số nhiều:',
        sentence: 'All our friends _____ cheering and clapping for Oliver!',
        options: ['is', 'am', 'are', 'be'],
        correctIndex: 2,
        explanationVi: '"All our friends" là số nhiều nên dùng "are".',
      },
    ],
  },
  {
    ep: 4,
    season: 1,
    cambridgeStage: 'Cambridge Movers',
    episodeDeckId: 'sitcom-ep4-fundraiser-market',
    vocabDeckId: 'sitcom-ep4-vocab',
    sceneId: 'market',
    title: 'Ngữ pháp Tập 4 · Chuyến Đi Chợ Sáng Cùng Cả Nhóm',
    topicName: 'some / any & How many / How much',
    summary:
      'Một chủ điểm rất sát thực tế ở Cambridge Movers: cách hỏi số lượng và nói "có một ít / không có chút nào" khi đi chợ mua trái cây, sữa, phô mai và mật ong.',
    stickerClass: 'bg-[#FFE3EE] text-[#C22568]',
    whenToUseVi:
      'Dùng khi mua sắm, gọi món hoặc kiểm tra giỏ đồ ăn: phải nhìn xem danh từ đó ĐẾM ĐƯỢC số nhiều (apples, lemons) hay KHÔNG ĐẾM ĐƯỢC (milk, cheese, honey, bread, money).',
    goldenTipVi:
      'Mẹo nhớ 2 dòng: Đếm được → HOW MANY + danh từ số nhiều! Không đếm được → HOW MUCH + danh từ số ít! Câu (+) dùng SOME, câu (−)/(?) dùng ANY.',
    structures: [
      {
        label: 'Câu khẳng định (+)',
        formula: 'some + danh từ đếm được số nhiều / không đếm được',
        exampleEn: 'We have some milk in two glass bottles.',
        exampleVi: 'Tụi mình có ít sữa trong hai chai thuỷ tinh.',
        badgeClass: 'bg-[#DFF6F3] text-[#0B7A6F]',
      },
      {
        label: 'Phủ định (−) & Hỏi (?)',
        formula: 'any + danh từ số nhiều / không đếm được',
        exampleEn: 'Do we have any cheese? — We don’t have any cheese yet.',
        exampleVi: 'Tụi mình có phô mai không? — Chưa có miếng nào cả.',
        badgeClass: 'bg-[#FFE3EE] text-[#C22568]',
      },
      {
        label: 'Hỏi số lượng & giá',
        formula: 'How many + Ns?  |  How much + U / giá tiền?',
        exampleEn: 'How many apples do we need? / How much is a jar of honey?',
        exampleVi: 'Mình cần bao nhiêu quả táo? / Một hũ mật ong giá bao nhiêu?',
        badgeClass: 'bg-[#E4F5FF] text-[#07539B]',
      },
    ],
    rulesTitle: '4 quy tắc đi chợ không bao giờ nhầm',
    rules: [
      {
        heading: '1. Danh từ đếm được số nhiều (apples, bananas, lemons)',
        detailVi: 'Có thể đếm 1, 2, 3... quả và có đuôi -s/-es → hỏi bằng "How many".',
        sample: 'How many lemons are inside your bag?',
      },
      {
        heading: '2. Danh từ không đếm được (milk, cheese, bread, honey, money)',
        detailVi: 'Không thêm -s trực tiếp vào chúng → hỏi bằng "How much".',
        sample: 'How much money do we have today?',
      },
      {
        heading: '3. Phân biệt nhanh “some” và “any”',
        detailVi: 'Câu khẳng định (+) dùng "some". Câu phủ định (−) và câu hỏi thông thường (?) dùng "any".',
        sample: 'There are some oranges. / Are there any oranges?',
      },
      {
        heading: '4. Hỏi giá tiền luôn dùng “How much”',
        detailVi: 'Dù hỏi giá 1 món (is) hay nhiều món (are), luôn bắt đầu bằng "How much".',
        sample: 'How much is a jar of honey?',
      },
    ],
    table: {
      title: 'Phân loại thực phẩm trong Tập 4',
      columns: ['Nhóm danh từ', 'Từ trong bài', 'Câu hỏi đúng'],
      rows: [
        ['Đếm được số nhiều', 'apples, bananas, oranges, lemons', 'How many apples...?'],
        ['Không đếm được', 'bread, milk, cheese, honey, juice', 'How much milk...?'],
        ['Tiền bạc / giá cả', 'money, price', 'How much money / is it?'],
        ['Câu khẳng định / phủ định', 'some (có ít) / any (chút nào)', 'some bread / not any cheese'],
      ],
    },
    commonMistakes: [
      {
        wrong: 'How many money do we have?',
        right: 'How much money do we have?',
        whyVi: '"money" là danh từ không đếm được nên bắt buộc dùng "How much".',
      },
      {
        wrong: 'We don’t have some cheese yet.',
        right: 'We don’t have any cheese yet.',
        whyVi: 'Trong câu phủ định phải đổi "some" thành "any".',
      },
      {
        wrong: 'How much apples do we need?',
        right: 'How many apples do we need?',
        whyVi: '"apples" đếm được từng quả (số nhiều) nên dùng "How many".',
      },
    ],
    dialogueExamples: [
      {
        speaker: 'Chloe',
        en: 'Hi, I am Chloe! How many apples do we need for the whole class?',
        highlight: 'How many apples',
        vi: 'Chào cả nhóm, mình là Chloe! Lớp mình cần bao nhiêu quả táo nhỉ?',
      },
      {
        speaker: 'Emma',
        en: 'We need ten red apples and some yellow bananas. Are there any oranges here?',
        highlight: 'some yellow bananas ... any oranges',
        vi: 'Tụi mình cần mười quả táo đỏ và vài quả chuối vàng. Ở đây có quả cam nào không?',
      },
      {
        speaker: 'Leo',
        en: 'We have some milk in two glass bottles, but we don’t have any cheese yet.',
        highlight: 'some milk ... any cheese',
        vi: 'Tụi mình có ít sữa trong hai chai thuỷ tinh rồi, nhưng chưa có miếng phô mai nào đâu.',
      },
      {
        speaker: 'Emma',
        en: 'Excuse me, how much is a jar of warm golden honey?',
        highlight: 'how much is',
        vi: 'Chú ơi, một hũ mật ong vàng ấm áp giá bao nhiêu ạ?',
      },
    ],
    quiz: [
      {
        id: 'ep4-q1',
        questionVi: 'Chọn “How many” hoặc “How much”:',
        sentence: '_____ lemons are inside Oliver’s shopping bag?',
        options: ['How much', 'How many', 'How any', 'How some'],
        correctIndex: 1,
        explanationVi: '"lemons" là danh từ đếm được số nhiều nên dùng "How many".',
      },
      {
        id: 'ep4-q2',
        questionVi: 'Hoàn thành câu phủ định:',
        sentence: 'We don’t have _____ cheese in the kitchen yet.',
        options: ['some', 'a', 'any', 'many'],
        correctIndex: 2,
        explanationVi: 'Câu phủ định dùng "any" trước danh từ không đếm được "cheese".',
      },
      {
        id: 'ep4-q3',
        questionVi: 'Chọn từ đúng để hỏi giá tiền:',
        sentence: 'Excuse me, _____ is a jar of golden honey?',
        options: ['how many', 'how much', 'how some', 'how are'],
        correctIndex: 1,
        explanationVi: 'Luôn dùng "How much is...?" khi hỏi giá một món đồ.',
      },
      {
        id: 'ep4-q4',
        questionVi: 'Chọn từ đúng trong câu khẳng định:',
        sentence: 'The baker gave us _____ fresh bread in a paper bag.',
        options: ['any', 'many', 'some', 'a'],
        correctIndex: 2,
        explanationVi: 'Câu khẳng định với danh từ không đếm được "bread" dùng "some".',
      },
      {
        id: 'ep4-q5',
        questionVi: 'Chọn câu ĐÚNG ngữ pháp:',
        sentence: 'Chọn câu hỏi số lượng chính xác:',
        options: [
          'How many money do we have?',
          'How much apples do we need?',
          'Are there any oranges here?',
          'We need any yellow bananas.',
        ],
        correctIndex: 2,
        explanationVi: '"Are there any oranges here?" dùng đúng "any" trong câu hỏi số nhiều.',
      },
    ],
  },
  {
    ep: 5,
    season: 1,
    cambridgeStage: 'Cambridge Movers',
    episodeDeckId: 'sitcom-ep5-canteen-secret',
    vocabDeckId: 'sitcom-ep5-vocab',
    sceneId: 'canteen',
    title: 'Ngữ pháp Tập 5 · Thói Quen Giờ Ăn Trưa Của Mrs. Rose',
    topicName: 'Hiện tại đơn & Trạng từ tần suất',
    summary:
      'Chủ điểm cốt lõi của Cambridge Movers: kể thói quen lặp lại hằng ngày với always / usually / often / sometimes / never đúng vị trí trong câu.',
    stickerClass: 'bg-[#F6EDFF] text-[#53149A]',
    whenToUseVi:
      'Dùng thì Hiện tại đơn kèm trạng từ chỉ tần suất khi kể lịch sinh hoạt, thói quen ăn sáng – trưa – tối, việc lặp lại mỗi sáng, mỗi thứ Sáu.',
    goldenTipVi:
      'Ghi nhớ 2 quy tắc vàng: (1) He/She/It phải thêm -s/-es vào động từ thường; (2) Trạng từ tần suất đứng TRƯỚC động từ thường (I always open) nhưng đứng SAU động từ "to be" (He is always thirsty!).',
    structures: [
      {
        label: 'Chủ ngữ số nhiều / I',
        formula: 'I / You / We / They + trạng từ + V nguyên mẫu',
        exampleEn: 'We usually buy fruit from the market on Fridays.',
        exampleVi: 'Tụi em thường mua trái cây ở chợ vào mỗi thứ Sáu.',
        badgeClass: 'bg-[#DFF6F3] text-[#0B7A6F]',
      },
      {
        label: 'Chủ ngữ số ít',
        formula: 'He / She / It + trạng từ + V(s/es)',
        exampleEn: 'Oliver never forgets his orange juice!',
        exampleVi: 'Oliver không bao giờ quên nước cam đâu!',
        badgeClass: 'bg-[#F6EDFF] text-[#53149A]',
      },
      {
        label: 'Hỏi tần suất',
        formula: 'How often + do / does + S + V nguyên mẫu?',
        exampleEn: 'How often do you have breakfast at school?',
        exampleVi: 'Em có thường ăn sáng ở trường không?',
        badgeClass: 'bg-[#E4F5FF] text-[#07539B]',
      },
    ],
    rulesTitle: 'Thang tần suất & vị trí chính xác trong câu',
    rules: [
      {
        heading: '1. Thang phần trăm từ 100% xuống 0%',
        detailVi: 'Sắp xếp dễ nhớ từ việc ngày nào cũng làm tới việc chưa từng làm.',
        sample: 'always (100%) → usually (80%) → often (60%) → sometimes (40%) → never (0%)',
      },
      {
        heading: '2. Đứng TRƯỚC động từ thường',
        detailVi: 'Với các động từ hành động (eat, buy, cook, forget, drink), trạng từ chen ngay trước động từ.',
        sample: 'I always open the kitchen. · I often drink warm tea.',
      },
      {
        heading: '3. Đứng SAU động từ “to be”',
        detailVi: 'Khi câu dùng am / is / are, trạng từ tần suất lùi ra đứng ngay sau nó.',
        sample: 'He is always thirsty after sport!',
      },
      {
        heading: '4. “Never” đã mang nghĩa phủ định rồi!',
        detailVi: 'Không dùng "don’t never" hay "doesn’t never" — chỉ dùng "never" cùng động từ khẳng định.',
        sample: 'Đúng: Oliver never forgets. | Sai: Oliver doesn’t never forget.',
      },
    ],
    table: {
      title: 'Bảng tần suất & ví dụ ngay trong Tập 5',
      columns: ['Trạng từ', 'Mức độ', 'Câu trích từ bài'],
      rows: [
        ['always', '100% · luôn luôn', 'I always open the kitchen at seven.'],
        ['usually', '80% · thường xuyên', 'We usually buy fruit on Fridays.'],
        ['often', '60% · hay', 'I often drink warm tea in the staffroom.'],
        ['sometimes', '40% · thỉnh thoảng', 'I sometimes add apple slices.'],
        ['never', '0% · không bao giờ', 'Oliver never forgets his orange juice.'],
      ],
    },
    commonMistakes: [
      {
        wrong: 'Oliver is thirsty always after sport.',
        right: 'Oliver is always thirsty after sport.',
        whyVi: 'Trạng từ "always" phải đứng ngay SAU động từ "is", trước tính từ "thirsty".',
      },
      {
        wrong: 'She cook always warm soup.',
        right: 'She always cooks warm soup.',
        whyVi: 'Chủ ngữ "She" phải chia "cooks", và "always" đứng trước động từ thường.',
      },
      {
        wrong: 'He doesn’t never forget his juice.',
        right: 'He never forgets his juice.',
        whyVi: 'Không ghép 2 từ phủ định với nhau; chỉ dùng "never + V(s/es)".',
      },
    ],
    dialogueExamples: [
      {
        speaker: 'Mrs. Rose',
        en: 'Welcome to my canteen! I always open the kitchen at seven every morning.',
        highlight: 'always open',
        vi: 'Chào mừng tới căn-tin của cô! Sáng nào cô cũng mở bếp lúc bảy giờ đấy.',
      },
      {
        speaker: 'Emma',
        en: 'And Oliver never forgets his orange juice—he is always thirsty after sport!',
        highlight: 'never forgets ... is always thirsty',
        vi: 'Còn Oliver không bao giờ quên nước cam đâu—cậu ấy lúc nào cũng khát sau giờ thể thao!',
      },
      {
        speaker: 'Mr. Carter',
        en: 'How often do you have breakfast at school, Chloe?',
        highlight: 'How often do you have',
        vi: 'Em có thường ăn sáng ở trường không, Chloe?',
      },
      {
        speaker: 'Ms. Natalie',
        en: 'I often drink warm tea in the staffroom after my morning class.',
        highlight: 'often drink',
        vi: 'Cô hay uống trà ấm trong phòng giáo viên sau tiết học buổi sáng.',
      },
    ],
    quiz: [
      {
        id: 'ep5-q1',
        questionVi: 'Chọn câu có vị trí đúng của “always”:',
        sentence: 'Chọn câu ĐÚNG với động từ “to be”:',
        options: [
          'Oliver always is thirsty after sport.',
          'Oliver is always thirsty after sport.',
          'Always Oliver is thirsty after sport.',
          'Oliver is thirsty always after sport.',
        ],
        correctIndex: 1,
        explanationVi: 'Trạng từ chỉ tần suất đứng ngay SAU động từ "is/am/are".',
      },
      {
        id: 'ep5-q2',
        questionVi: 'Chọn dạng động từ đúng cho chủ ngữ “Mrs. Rose”:',
        sentence: 'Mrs. Rose usually _____ warm soup at lunchtime.',
        options: ['cook', 'cooks', 'cooking', 'cooked'],
        correctIndex: 1,
        explanationVi: 'Chủ ngữ ngôi thứ ba số ít ở Hiện tại đơn phải thêm -s: cooks.',
      },
      {
        id: 'ep5-q3',
        questionVi: 'Chọn từ để hỏi tần suất đúng:',
        sentence: '_____ do you eat breakfast at school, Chloe?',
        options: ['How many', 'How much', 'How often', 'How long'],
        correctIndex: 2,
        explanationVi: '"How often" dùng để hỏi mức độ thường xuyên làm một việc gì.',
      },
      {
        id: 'ep5-q4',
        questionVi: 'Hoàn thành câu với nghĩa “không bao giờ”:',
        sentence: 'Oliver _____ forgets his orange juice.',
        options: ['doesn’t never', 'never', 'not never', 'don’t'],
        correctIndex: 1,
        explanationVi: '"never" đã mang nghĩa phủ định rồi nên đi thẳng với động từ "forgets".',
      },
      {
        id: 'ep5-q5',
        questionVi: 'Chọn trợ động từ hỏi đúng với “our class”:',
        sentence: '_____ our class go to the science lab on Thursdays?',
        options: ['Do', 'Are', 'Is', 'Does'],
        correctIndex: 3,
        explanationVi: '"our class" là danh từ số ít nên dùng trợ động từ "Does".',
      },
    ],
  },
  {
    ep: 6,
    season: 1,
    cambridgeStage: 'Cambridge Movers',
    episodeDeckId: 'sitcom-ep6-science-fair',
    vocabDeckId: 'sitcom-ep6-vocab',
    sceneId: 'science_lab',
    title: 'Ngữ pháp Tập 6 · Chuyện Hôm Qua Ở Phòng Thí Nghiệm',
    topicName: 'Thì Quá khứ đơn (Past Simple)',
    summary:
      'Đi thật sâu và chắc vào bước chuyển lớn cuối Mùa 1 của Cambridge Movers: kể chuyện đã diễn ra hôm qua với was / were, động từ thêm -ed và dạng V2.',
    stickerClass: 'bg-[#FFF3CC] text-[#B45309]',
    whenToUseVi:
      'Dùng thì Quá khứ đơn khi kể một việc đã xảy ra và kết thúc rồi (yesterday, last year, this morning). Trong Tập 6, cả lớp kể lại quá trình chuẩn bị mô hình núi lửa hôm qua.',
    goldenTipVi:
      'Quy tắc vàng: hễ câu đã có "did" hoặc "didn’t" thì động từ chính LUÔN quay về nguyên mẫu (What did you put? / it did not make a mess!).',
    structures: [
      {
        label: 'Khẳng định (+)',
        formula: 'S + V-ed / V2  (hoặc was / were)',
        exampleEn: 'Yesterday I painted our model volcano brown and red.',
        exampleVi: 'Hôm qua em đã tô mô hình núi lửa màu nâu và đỏ.',
        badgeClass: 'bg-[#DFF6F3] text-[#0B7A6F]',
      },
      {
        label: 'Phủ định (−)',
        formula: 'S + didn’t + V nguyên mẫu  (hoặc wasn’t / weren’t)',
        exampleEn: 'It did not make a mess!',
        exampleVi: 'Nó không hề làm bẩn chút nào cả!',
        badgeClass: 'bg-[#FFE3EE] text-[#C22568]',
      },
      {
        label: 'Nghi vấn (?)',
        formula: '(Wh-) + Did + S + V nguyên mẫu?',
        exampleEn: 'Did you see our blue banner, Ms. Hana?',
        exampleVi: 'Cô Hana có thấy tấm băng-rôn xanh của tụi em không ạ?',
        badgeClass: 'bg-[#E4F5FF] text-[#07539B]',
      },
    ],
    rulesTitle: '4 điểm cốt lõi của Quá khứ đơn (Movers)',
    rules: [
      {
        heading: '1. Động từ có quy tắc thêm -ed',
        detailVi: 'Với đa số động từ chỉ thêm -ed; nếu tận cùng -e chỉ thêm -d; gấp đôi phụ âm cuối với từ ngắn (clap → clapped).',
        sample: 'prepare → prepared · paint → painted · clap → clapped',
      },
      {
        heading: '2. Động từ bất quy tắc đổi dạng V2',
        detailVi: 'Thuộc dần từng nhóm nhỏ thông dụng qua câu chuyện.',
        sample: 'see → saw · make → made · bring → brought · leave → left',
      },
      {
        heading: '3. Quá khứ của động từ “be”',
        detailVi: 'Không dùng "did" với be! I / he / she / it đi với "was"; you / we / they đi với "were".',
        sample: 'Last year’s fair was good. Today and yesterday were better!',
      },
      {
        heading: '4. Trả lời ngắn thật gọn gàng',
        detailVi: 'Hỏi "Did you...?" thì trả lời "Yes, I did." hoặc "No, I didn’t.".',
        sample: 'Did you see our banner? — Yes, I did!',
      },
    ],
    table: {
      title: 'Bảng động từ quá khứ trong Tập 6',
      columns: ['Nguyên mẫu (V1)', 'Quá khứ (V2 / -ed)', 'Loại động từ'],
      rows: [
        ['prepare', 'prepared', 'Có quy tắc (thêm -d)'],
        ['paint / pour / clean', 'painted / poured / cleaned', 'Có quy tắc (thêm -ed)'],
        ['clap', 'clapped', 'Gấp đôi chữ p + ed'],
        ['see', 'saw', 'Bất quy tắc'],
        ['make', 'made', 'Bất quy tắc'],
        ['bring', 'brought', 'Bất quy tắc'],
        ['leave', 'left', 'Bất quy tắc'],
      ],
    },
    commonMistakes: [
      {
        wrong: 'Did you saw our blue banner?',
        right: 'Did you see our blue banner?',
        whyVi: 'Đã có "Did" ở đầu câu thì động từ chính quay về nguyên mẫu "see".',
      },
      {
        wrong: 'It didn’t made a mess.',
        right: 'It didn’t make a mess.',
        whyVi: 'Sau "didn’t" luôn dùng nguyên mẫu "make".',
      },
      {
        wrong: 'I bringed my big umbrella.',
        right: 'I brought my big umbrella.',
        whyVi: '"bring" là động từ bất quy tắc: quá khứ là "brought".',
      },
    ],
    dialogueExamples: [
      {
        speaker: 'Mr. Whitaker',
        en: 'Good afternoon! I was very happy when I saw all sixteen students yesterday!',
        highlight: 'was ... saw',
        vi: 'Chào buổi chiều! Thầy vui lắm khi hôm qua thấy đủ mười sáu em học sinh!',
      },
      {
        speaker: 'Finn',
        en: 'I poured warm water and red colour inside—it did not make a mess!',
        highlight: 'poured ... did not make',
        vi: 'Em rót nước ấm và màu đỏ vào trong—nó không làm bẩn chút nào ạ!',
      },
      {
        speaker: 'Grace',
        en: 'And I made tiny paper trees! Did you see our blue banner, Ms. Hana?',
        highlight: 'made ... Did you see',
        vi: 'Còn em làm mấy cây giấy tí hon! Cô Hana có thấy tấm băng-rôn xanh của tụi em không ạ?',
      },
      {
        speaker: 'Ms. Hana',
        en: 'Yes, I did! It looked wonderful. What did you put inside the bottle, Finn?',
        highlight: 'Yes, I did ... did you put',
        vi: 'Cô thấy rồi! Nó đẹp lắm. Em đã cho gì vào trong cái chai thế, Finn?',
      },
    ],
    quiz: [
      {
        id: 'ep6-q1',
        questionVi: 'Chọn dạng quá khứ đúng của “make”:',
        sentence: 'Yesterday Grace _____ tiny paper trees for the volcano.',
        options: ['maked', 'made', 'making', 'makes'],
        correctIndex: 1,
        explanationVi: '"make" là động từ bất quy tắc nên quá khứ đơn là "made".',
      },
      {
        id: 'ep6-q2',
        questionVi: 'Chọn động từ đúng sau “Did”:',
        sentence: 'Did you _____ our blue banner, Ms. Hana?',
        options: ['saw', 'seen', 'see', 'seeing'],
        correctIndex: 2,
        explanationVi: 'Đã có "Did" nên động từ chính trở về nguyên mẫu: see.',
      },
      {
        id: 'ep6-q3',
        questionVi: 'Chọn quá khứ của “bring”:',
        sentence: 'Mr. Whitaker _____ his big umbrella just in case.',
        options: ['bringed', 'brings', 'brought', 'bringing'],
        correctIndex: 2,
        explanationVi: 'Quá khứ bất quy tắc của "bring" là "brought".',
      },
      {
        id: 'ep6-q4',
        questionVi: 'Điền dạng đúng của “be” ở quá khứ:',
        sentence: 'Yesterday and today _____ even better than last year!',
        options: ['was', 'were', 'are', 'did'],
        correctIndex: 1,
        explanationVi: '"Yesterday and today" là hai mốc (số nhiều) nên dùng "were".',
      },
      {
        id: 'ep6-q5',
        questionVi: 'Chọn câu phủ định đúng ở quá khứ đơn:',
        sentence: 'The orange foam _____ a mess on the science table.',
        options: ['didn’t made', 'not made', 'didn’t make', 'wasn’t make'],
        correctIndex: 2,
        explanationVi: 'Phủ định Quá khứ đơn với động từ thường là: didn’t + V nguyên mẫu.',
      },
    ],
  },
];

export const SEASON_2_GRAMMAR_LESSONS: EpisodeGrammarLesson[] = [
  {
    ep: 7,
    season: 2,
    cambridgeStage: 'Cambridge Flyers',
    episodeDeckId: 'sitcom-ep7-locked-gate',
    vocabDeckId: 'sitcom-ep7-vocab',
    sceneId: 'school_gate',
    title: 'Ngữ pháp Tập 7 · Cánh Cổng Khoá Sớm',
    topicName: 'Thì Quá khứ tiếp diễn (Past Continuous)',
    summary:
      'Một chủ điểm duy nhất mở đầu Cambridge Flyers: tả hành động ĐANG diễn ra trong quá khứ thì có việc khác xen vào, kết hợp mượt với when và while.',
    stickerClass: 'bg-[#DFF6F3] text-[#0B7A6F]',
    whenToUseVi:
      'Dùng thì Quá khứ tiếp diễn khi kể bối cảnh đang diễn ra lúc sáng nay (tưới hoa, ăn bánh sừng bò, lau kệ sách) thì bất ngờ xảy ra sự cố (ổ khoá sập lại, nghe tiếng cạch lớn).',
    goldenTipVi:
      'Mẹo vàng phân biệt WHEN & WHILE: sau WHILE là hành động DÀI đang diễn ra (was/were + V-ing). Sau WHEN là hành động NGẮN cắt ngang (V2/ed)!',
    structures: [
      {
        label: 'Khẳng định (+)',
        formula: 'S + was / were + V-ing',
        exampleEn: 'I was watering the pink blossoms when the padlock clicked shut.',
        exampleVi: 'Lúc tôi đang tưới mấy cây hoa hồng thì chiếc ổ khoá tự sập lại.',
        badgeClass: 'bg-[#DFF6F3] text-[#0B7A6F]',
      },
      {
        label: 'Phủ định (−)',
        formula: 'S + wasn’t / weren’t + V-ing',
        exampleEn: 'Mr. Sam wasn’t locking the gate on purpose.',
        exampleVi: 'Bác Sam không hề cố ý khoá cổng trường đâu.',
        badgeClass: 'bg-[#FFE3EE] text-[#C22568]',
      },
      {
        label: 'Nghi vấn (?)',
        formula: '(Wh-) + was / were + S + V-ing?',
        exampleEn: 'Who was hiding behind the noticeboard at seven?',
        exampleVi: 'Ai đã nấp sau bảng tin lúc bảy giờ sáng thế?',
        badgeClass: 'bg-[#E4F5FF] text-[#07539B]',
      },
    ],
    rulesTitle: '4 điểm cần nhớ với Past Continuous',
    rules: [
      {
        heading: '1. Chia “was” hay “were” theo chủ ngữ',
        detailVi: 'I / he / she / it / tên riêng đi với "was"; you / we / they đi với "were".',
        sample: 'I was eating a croissant. · While you were panicking...',
      },
      {
        heading: '2. Hành động dài + hành động cắt ngang (when)',
        detailVi: 'Vế đang làm chia was/were + V-ing; vế xảy đến bất ngờ chia Quá khứ đơn.',
        sample: 'I was dusting the shelves when I spotted a map.',
      },
      {
        heading: '3. Hai việc diễn ra song song (while)',
        detailVi: 'Khi cả hai việc cùng kéo dài một lúc trong quá khứ, cả hai vế đều chia was/were + V-ing.',
        sample: 'While your volcano was shining, an older clue was waiting.',
      },
      {
        heading: '4. Không quên “was/were” trước V-ing',
        detailVi: 'Quá khứ tiếp diễn luôn phải có cả 2 thành phần: was/were + động từ đuôi -ing.',
        sample: 'I was carrying the master key the whole time!',
      },
    ],
    table: {
      title: 'Phân biệt nhanh when & while trong Tập 7',
      columns: ['Từ nối', 'Thì thường đi sau', 'Ví dụ thực tế'],
      rows: [
        ['when', 'Quá khứ đơn (việc ngắn)', '...when the padlock clicked shut.'],
        ['while', 'Quá khứ tiếp diễn (việc dài)', 'While you were panicking, a note slipped in.'],
        ['while (song song)', 'Quá khứ tiếp diễn ở cả 2 vế', 'While it was shining, a clue was waiting.'],
      ],
    },
    commonMistakes: [
      {
        wrong: 'I watering the flowers when the bell rang.',
        right: 'I was watering the flowers when the bell rang.',
        whyVi: 'Thiếu trợ động từ "was" trước V-ing.',
      },
      {
        wrong: 'While you was panicking, a note slipped in.',
        right: 'While you were panicking, a note slipped in.',
        whyVi: 'Chủ ngữ "you" luôn đi với "were", không bao giờ đi với "was".',
      },
      {
        wrong: 'I was eating a croissant when I was hearing a clank.',
        right: 'I was eating a croissant when I heard a clank.',
        whyVi: 'Tiếng "cạch" xảy ra bất ngờ trong 1 giây → dùng Quá khứ đơn "heard".',
      },
    ],
    dialogueExamples: [
      {
        speaker: 'Mr. Sam',
        en: 'Easy there, sir! I was watering the pink blossoms when the spare padlock clicked shut.',
        highlight: 'was watering ... clicked',
        vi: 'Bình tĩnh nào thầy ơi! Lúc tôi đang tưới hoa hồng thì ổ khoá dự phòng tự sập lại.',
      },
      {
        speaker: 'Oliver',
        en: 'Uh-oh! I was eating a warm croissant when I heard the big clank—I thought it was thunder!',
        highlight: 'was eating ... heard',
        vi: 'Ối không! Lúc mình đang ăn bánh sừng bò nóng thì nghe tiếng cạch rõ to!',
      },
      {
        speaker: 'Grace',
        en: 'Haha, classic Oliver! Look—while you were panicking, a folded paper note slipped through the bars.',
        highlight: 'while you were panicking',
        vi: 'Haha! Lúc cậu đang cuống cuồng thì một mẩu giấy gấp trượt qua song cổng.',
      },
      {
        speaker: 'Mr. Sam',
        en: 'Funny enough, I was dusting the high wooden shelves last week when I spotted a dusty leather map.',
        highlight: 'was dusting ... spotted',
        vi: 'Tuần trước lúc tôi đang lau kệ gỗ cao thì tình cờ thấy một tấm bản đồ da phủ bụi.',
      },
    ],
    quiz: [
      {
        id: 'ep7-q1',
        questionVi: 'Hoàn thành câu kể hành động đang diễn ra:',
        sentence: 'Mr. Sam _____ the blossoms when the padlock clicked shut.',
        options: ['watered', 'was watering', 'were watering', 'is watering'],
        correctIndex: 1,
        explanationVi: 'Chủ ngữ số ít "Mr. Sam" + hành động đang làm → "was watering".',
      },
      {
        id: 'ep7-q2',
        questionVi: 'Chọn động từ đúng cho chủ ngữ “you”:',
        sentence: 'While you _____ panicking, a note slipped through the bars.',
        options: ['was', 'were', 'are', 'did'],
        correctIndex: 1,
        explanationVi: 'Với chủ ngữ "you" ở quá khứ luôn dùng "were".',
      },
      {
        id: 'ep7-q3',
        questionVi: 'Chọn thì đúng cho hành động ngắn cắt ngang:',
        sentence: 'Oliver was eating a croissant when he _____ a loud clank.',
        options: ['was hearing', 'heard', 'hears', 'hearing'],
        correctIndex: 1,
        explanationVi: 'Hành động cắt ngang sau "when" chia Quá khứ đơn: heard.',
      },
      {
        id: 'ep7-q4',
        questionVi: 'Chọn từ nối đúng:',
        sentence: '_____ I was dusting the shelves, I spotted a leather map.',
        options: ['While', 'Ago', 'Yesterday', 'Yet'],
        correctIndex: 0,
        explanationVi: '"While" đứng trước vế đang diễn ra (was dusting).',
      },
      {
        id: 'ep7-q5',
        questionVi: 'Chọn câu hỏi Quá khứ tiếp diễn đúng:',
        sentence: 'Who _____ behind the noticeboard at seven this morning?',
        options: ['was hide', 'did hiding', 'was hiding', 'were hide'],
        correctIndex: 2,
        explanationVi: '"Who" được tính như số ít → "was hiding".',
      },
    ],
  },
  {
    ep: 8,
    season: 2,
    cambridgeStage: 'Cambridge Flyers',
    episodeDeckId: 'sitcom-ep8-library-map',
    vocabDeckId: 'sitcom-ep8-vocab',
    sceneId: 'library',
    title: 'Ngữ pháp Tập 8 · Tấm Bản Đồ Trong Thư Viện Cổ',
    topicName: 'So sánh nhất (Superlatives)',
    summary:
      'Đi sâu vào một chủ điểm duy nhất trong Cambridge Flyers: dùng “the + adj-est” và “the most + adj” để chỉ ra nơi yên tĩnh nhất, quyển sách cổ nhất và bản đồ thú vị nhất.',
    stickerClass: 'bg-[#FFF3CC] text-[#8A6A00]',
    whenToUseVi:
      'Dùng so sánh nhất khi so sánh 1 người/vật với TOÀN BỘ nhóm (từ 3 trở lên): căn phòng yên tĩnh nhất trường, quyển sách cổ nhất trên kệ, bức ảnh quan trọng nhất.',
    goldenTipVi:
      'Tuyệt đối đừng bao giờ quên chữ "THE" ở phía trước! (the oldest book, the most exciting map — không nói oldest book!).',
    structures: [
      {
        label: 'Tính từ ngắn (1 âm tiết)',
        formula: 'the + adj-est  (hoặc -iest nếu tận cùng -y)',
        exampleEn: 'That brown atlas is the oldest book on this wooden shelf.',
        exampleVi: 'Quyển tập bản đồ nâu đó là quyển sách cổ nhất trên kệ gỗ này.',
        badgeClass: 'bg-[#DFF6F3] text-[#0B7A6F]',
      },
      {
        label: 'Tính từ dài (≥ 2–3 âm tiết)',
        formula: 'the most + adj',
        exampleEn: 'That map is the most exciting treasure chart all year!',
        exampleVi: 'Tấm bản đồ đó là bản đồ kho báu thú vị nhất cả năm!',
        badgeClass: 'bg-[#E4F5FF] text-[#07539B]',
      },
      {
        label: 'Phạm vi so sánh',
        formula: 'in + nơi chốn/nhóm  |  of all',
        exampleEn: 'We’re hunting inside the quietest room in school.',
        exampleVi: 'Tụi mình đang tìm kiếm trong căn phòng yên tĩnh nhất trường.',
        badgeClass: 'bg-[#FFF3CC] text-[#8A6A00]',
      },
    ],
    rulesTitle: '4 quy tắc biến đổi so sánh nhất',
    rules: [
      {
        heading: '1. Tính từ ngắn thêm -est',
        detailVi: 'Với tính từ 1 âm tiết thêm -est; tận cùng -e chỉ thêm -st.',
        sample: 'old → the oldest · near → the nearest · bright → the brightest',
      },
      {
        heading: '2. Tính từ kết thúc bằng phụ âm + y',
        detailVi: 'Đổi chữ -y thành -i rồi mới thêm -est.',
        sample: 'pretty → the prettiest · cosy → the cosiest · creaky → the creakiest',
      },
      {
        heading: '3. Gấp đôi phụ âm cuối với từ ngắn (C-V-C)',
        detailVi: 'Từ 1 nguyên âm kẹp giữa 2 phụ âm thì gấp đôi phụ âm cuối.',
        sample: 'big → the biggest · hot → the hottest',
      },
      {
        heading: '4. Tính từ dài dùng “the most + adj”',
        detailVi: 'Không thêm đuôi -est cho tính từ dài như exciting hay important.',
        sample: 'the most exciting · the most important',
      },
    ],
    table: {
      title: 'Tổng hợp tính từ so sánh nhất trong Tập 8',
      columns: ['Tính từ gốc', 'So sánh nhất', 'Quy tắc'],
      rows: [
        ['quiet', 'the quietest', 'Thêm -est'],
        ['old', 'the oldest', 'Thêm -est'],
        ['big', 'the biggest', 'Gấp đôi chữ g + est'],
        ['pretty / cosy', 'the prettiest / the cosiest', 'Đổi -y → -iest'],
        ['exciting', 'the most exciting', 'Tính từ dài → the most'],
        ['important', 'the most important', 'Tính từ dài → the most'],
      ],
    },
    commonMistakes: [
      {
        wrong: 'It is the most old book on the shelf.',
        right: 'It is the oldest book on the shelf.',
        whyVi: '"old" là tính từ ngắn nên thêm -est, không dùng "most".',
      },
      {
        wrong: 'That is the excitingest treasure map.',
        right: 'That is the most exciting treasure map.',
        whyVi: '"exciting" là tính từ dài nên dùng "the most exciting".',
      },
      {
        wrong: 'This cafe bakes biggest muffins in town.',
        right: 'This cafe bakes the biggest muffins in town.',
        whyVi: 'Trước tính từ so sánh nhất bắt buộc phải có "the".',
      },
    ],
    dialogueExamples: [
      {
        speaker: 'Finn',
        en: 'Shh—keep it down, Oliver! Remember the note from the locked gate? We’re hunting inside the quietest room in school.',
        highlight: 'the quietest room',
        vi: 'Suỵt—nói khẽ thôi Oliver! Tụi mình đang tìm trong căn phòng yên tĩnh nhất trường.',
      },
      {
        speaker: 'Ms. Claire',
        en: 'Look along the top row, team—that brown atlas is definitely the oldest book on this wooden shelf.',
        highlight: 'the oldest book',
        vi: 'Nhìn hàng trên cùng kìa—quyển tập bản đồ nâu đó chắc chắn là quyển sách cổ nhất trên kệ.',
      },
      {
        speaker: 'Mr. Carter',
        en: 'Well, well! That folded map is the most exciting treasure chart I’ve checked all year!',
        highlight: 'the most exciting',
        vi: 'Chà chà! Tấm bản đồ gấp đó là bản đồ kho báu thú vị nhất thầy xem cả năm nay!',
      },
      {
        speaker: 'Oliver',
        en: 'And this corner cafe supposedly bakes the biggest honey muffins in town!',
        highlight: 'the biggest',
        vi: 'Và quán cà phê góc phố đó nghe nói nướng bánh muffin mật ong to nhất thị trấn!',
      },
    ],
    quiz: [
      {
        id: 'ep8-q1',
        questionVi: 'Chọn dạng so sánh nhất đúng của “old”:',
        sentence: 'That brown atlas is _____ book on this shelf.',
        options: ['the older', 'the oldest', 'the most old', 'oldest'],
        correctIndex: 1,
        explanationVi: '"old" là tính từ ngắn → dùng "the oldest".',
      },
      {
        id: 'ep8-q2',
        questionVi: 'Chọn so sánh nhất đúng cho tính từ dài:',
        sentence: 'It is _____ treasure chart I’ve checked all year!',
        options: ['the excitingest', 'most exciting', 'the most exciting', 'the more exciting'],
        correctIndex: 2,
        explanationVi: 'Tính từ dài luôn dùng "the most + adj": the most exciting.',
      },
      {
        id: 'ep8-q3',
        questionVi: 'Chọn từ viết đúng chính tả:',
        sentence: 'This corner cafe bakes _____ honey muffins in town!',
        options: ['the bigest', 'the biggest', 'the most big', 'biggest'],
        correctIndex: 1,
        explanationVi: '"big" gấp đôi phụ âm cuối thành "the biggest".',
      },
      {
        id: 'ep8-q4',
        questionVi: 'Chọn dạng đúng với tính từ tận cùng -y:',
        sentence: 'That symbol marks _____ corner cafe on Maple Street.',
        options: ['the cosyest', 'the most cosy', 'the cosiest', 'cosiest'],
        correctIndex: 2,
        explanationVi: 'Đổi chữ -y thành -i rồi thêm -est: the cosiest.',
      },
      {
        id: 'ep8-q5',
        questionVi: 'Chọn giới từ đúng chỉ phạm vi:',
        sentence: 'The library is the quietest room _____ school.',
        options: ['of', 'in', 'at', 'than'],
        correctIndex: 1,
        explanationVi: 'Đi với nơi chốn/không gian số ít (school, town) dùng giới từ "in".',
      },
    ],
  },
  {
    ep: 9,
    season: 2,
    cambridgeStage: 'Cambridge Flyers',
    episodeDeckId: 'sitcom-ep9-cafe-clue',
    vocabDeckId: 'sitcom-ep9-vocab',
    sceneId: 'cafe',
    title: 'Ngữ pháp Tập 9 · Kế Hoạch Từ Quán Cà Phê',
    topicName: 'Tương lai gần với “be going to”',
    summary:
      'Một chủ điểm cực hay và thường gặp nhất ở Cambridge Flyers: nói về kế hoạch, dự định đã sắp xếp sẵn cho chuyến đi biển Vịnh Nắng.',
    stickerClass: 'bg-[#E4F5FF] text-[#07539B]',
    whenToUseVi:
      'Dùng "be going to + V" khi bạn ĐÃ quyết định và lên kế hoạch từ trước (đi Vịnh Nắng ngày mai, nướng hai hộp bánh muffin, lái xe buýt lúc 6 giờ, không thức khuya tối nay).',
    goldenTipVi:
      'Luôn nhớ 3 mảnh ghép: [am/is/are] + [going to] + [V nguyên mẫu]! Nếu thiếu "to" hoặc quên "am/is/are" là sai ngay.',
    structures: [
      {
        label: 'Khẳng định (+)',
        formula: 'S + am / is / are + going to + V nguyên mẫu',
        exampleEn: 'We are going to visit Sunny Bay beach!',
        exampleVi: 'Tụi mình sẽ tới bãi biển Vịnh Nắng đấy!',
        badgeClass: 'bg-[#DFF6F3] text-[#0B7A6F]',
      },
      {
        label: 'Phủ định (−)',
        formula: 'S + am not / isn’t / aren’t + going to + V nguyên mẫu',
        exampleEn: 'I am not going to stay up late tonight.',
        exampleVi: 'Tối nay mình sẽ không thức khuya đâu.',
        badgeClass: 'bg-[#FFE3EE] text-[#C22568]',
      },
      {
        label: 'Nghi vấn (?)',
        formula: '(Wh-) + am / is / are + S + going to + V nguyên mẫu?',
        exampleEn: 'Where are we going to go tomorrow?',
        exampleVi: 'Ngày mai tụi mình sẽ đi đâu thế?',
        badgeClass: 'bg-[#E4F5FF] text-[#07539B]',
      },
    ],
    rulesTitle: '4 quy tắc dùng “be going to” tự nhiên như sách Flyers',
    rules: [
      {
        heading: '1. Chia đúng am / is / are theo chủ ngữ',
        detailVi: 'I + am going to · he/she/it + is going to · you/we/they + are going to.',
        sample: 'Coach Mason is going to drive the yellow minibus.',
      },
      {
        heading: '2. Động từ sau “going to” luôn nguyên mẫu',
        detailVi: 'Không thêm -s, -ed hay -ing sau cụm "going to".',
        sample: 'going to bake · going to take · going to dig',
      },
      {
        heading: '3. Phủ định đặt “not” ngay sau am / is / are',
        detailVi: 'Không thêm "don’t" hoặc "doesn’t" vào cấu trúc này.',
        sample: 'We aren’t going to dig near high water.',
      },
      {
        heading: '4. Dự đoán dựa vào dấu hiệu rõ ràng',
        detailVi: 'Dùng "It is going to be..." khi nhận định về thời tiết sáng mai ở biển.',
        sample: 'It is going to be breezy by the sea at dawn.',
      },
    ],
    table: {
      title: 'Kế hoạch đi Vịnh Nắng của cả nhóm (Tập 9)',
      columns: ['Nhân vật', 'Kế hoạch', 'Câu mẫu'],
      rows: [
        ['Mrs. Rose', 'Nướng bánh muffin', 'I am going to bake two boxes of muffins.'],
        ['Coach Mason', 'Lái xe buýt nhỏ', 'Coach Mason is going to drive at six.'],
        ['Cả nhóm', 'Thăm Vịnh Nắng', 'We are going to visit Sunny Bay!'],
        ['Emma', 'Ngủ sớm', 'I am not going to stay up late.'],
      ],
    },
    commonMistakes: [
      {
        wrong: 'We going to visit Sunny Bay tomorrow.',
        right: 'We are going to visit Sunny Bay tomorrow.',
        whyVi: 'Thiếu động từ "are" trước "going to".',
      },
      {
        wrong: 'She is going to bakes warm muffins.',
        right: 'She is going to bake warm muffins.',
        whyVi: 'Sau "going to" luôn là động từ nguyên mẫu "bake".',
      },
      {
        wrong: 'I don’t going to stay up late.',
        right: 'I am not going to stay up late.',
        whyVi: 'Phủ định của "be going to" dùng "am not / isn’t / aren’t", không dùng "don’t".',
      },
    ],
    dialogueExamples: [
      {
        speaker: 'Emma',
        en: 'Welcome to the corner cafe! Show us the map—where are we going to go tomorrow?',
        highlight: 'are we going to go',
        vi: 'Chào mừng tới quán cà phê! Ngày mai tụi mình sẽ đi đâu thế?',
      },
      {
        speaker: 'Mrs. Rose',
        en: 'How lovely! I am going to bake two boxes of warm honey muffins for your trip.',
        highlight: 'am going to bake',
        vi: 'Đáng yêu quá! Cô sẽ nướng hai hộp bánh muffin mật ong ấm nóng cho chuyến đi của các em.',
      },
      {
        speaker: 'Chloe',
        en: 'Awesome! And Coach Mason is going to drive the yellow school minibus at six.',
        highlight: 'is going to drive',
        vi: 'Tuyệt quá! Và thầy Mason sẽ lái chiếc xe buýt nhỏ màu vàng của trường lúc sáu giờ.',
      },
      {
        speaker: 'Daniel',
        en: 'Yes, he is! We aren’t going to dig near high water—safety comes first.',
        highlight: 'aren’t going to dig',
        vi: 'Có chứ! Tụi mình sẽ không đào gần lúc nước dâng đâu—an toàn là trên hết.',
      },
    ],
    quiz: [
      {
        id: 'ep9-q1',
        questionVi: 'Chọn động từ “be” đúng cho kế hoạch tương lai:',
        sentence: 'Coach Mason _____ going to drive the yellow minibus at six.',
        options: ['am', 'is', 'are', 'will'],
        correctIndex: 1,
        explanationVi: 'Chủ ngữ số ít "Coach Mason" đi với "is going to".',
      },
      {
        id: 'ep9-q2',
        questionVi: 'Chọn động từ đúng sau “going to”:',
        sentence: 'Mrs. Rose is going to _____ two boxes of honey muffins.',
        options: ['bakes', 'baking', 'bake', 'baked'],
        correctIndex: 2,
        explanationVi: 'Sau "going to" luôn là động từ nguyên mẫu: bake.',
      },
      {
        id: 'ep9-q3',
        questionVi: 'Chọn câu phủ định đúng:',
        sentence: 'Emma _____ going to stay up late tonight.',
        options: ['isn’t', 'doesn’t', 'not', 'won’t'],
        correctIndex: 0,
        explanationVi: 'Phủ định "be going to" với chủ ngữ "Emma" là "isn’t going to".',
      },
      {
        id: 'ep9-q4',
        questionVi: 'Hoàn thành câu hỏi dự định:',
        sentence: 'Is Leo going to check the weather tonight? — Yes, he _____.',
        options: ['does', 'is', 'going', 'will'],
        correctIndex: 1,
        explanationVi: 'Câu hỏi bắt đầu bằng "Is...?" thì trả lời ngắn bằng "Yes, he is.".',
      },
      {
        id: 'ep9-q5',
        questionVi: 'Chọn câu ĐÚNG ngữ pháp:',
        sentence: 'Chọn câu nói về dự định chính xác:',
        options: [
          'We going to meet at Daniel’s house.',
          'We are going meet at Daniel’s house.',
          'We are going to meet at Daniel’s house.',
          'We are going to meeting at Daniel’s house.',
        ],
        correctIndex: 2,
        explanationVi: 'Đủ cả 3 mảnh ghép: are + going to + meet nguyên mẫu.',
      },
    ],
  },
  {
    ep: 10,
    season: 2,
    cambridgeStage: 'Cambridge Flyers',
    episodeDeckId: 'sitcom-ep10-sleepover-pack',
    vocabDeckId: 'sitcom-ep10-vocab',
    sceneId: 'bedroom',
    title: 'Ngữ pháp Tập 10 · Đêm Soạn Vali Đầy Hỗn Loạn',
    topicName: 'must / have to / should (Bắt buộc & Lời khuyên)',
    summary:
      'Đi sâu vào cách phân biệt việc BẮT BUỘC (must / have to), điều BỊ CẤM (mustn’t), điều KHÔNG CẦN (don’t have to) và LỜI KHUYÊN (should / shouldn’t).',
    stickerClass: 'bg-[#FFE3EE] text-[#C22568]',
    whenToUseVi:
      'Chuẩn bị hành lý cho chuyến dã ngoại là dịp lý tưởng nhất để dùng nhóm động từ khuyết thiếu trong Cambridge Flyers: món gì bắt buộc mang, món gì không cần mang thêm, và nên chuẩn bị ra sao.',
    goldenTipVi:
      'Cặp dễ nhầm nhất: "MUSTN’T" = CẤM KHÔNG ĐƯỢC LÀM! Còn "DON’T HAVE TO" = KHÔNG BẮT BUỘC (muốn làm thì làm, không làm cũng không sao!).',
    structures: [
      {
        label: 'Bắt buộc (+)',
        formula: 'S + must / have to + V nguyên mẫu',
        exampleEn: 'First, everyone must bring a refillable water bottle.',
        exampleVi: 'Trước tiên, ai cũng phải mang theo một chai nước dùng lại được.',
        badgeClass: 'bg-[#DFF6F3] text-[#0B7A6F]',
      },
      {
        label: 'Cấm (−) vs. Không cần',
        formula: 'mustn’t + V (cấm)  |  don’t have to + V (không cần)',
        exampleEn: 'You mustn’t cram your whole bedroom! You don’t have to bring whistles.',
        exampleVi: 'Cậu không được nhồi cả phòng ngủ vào cặp! Không cần mang thêm còi đâu.',
        badgeClass: 'bg-[#FFE3EE] text-[#C22568]',
      },
      {
        label: 'Lời khuyên',
        formula: 'S + should / shouldn’t + V nguyên mẫu',
        exampleEn: 'You should wear sturdy trainers and shouldn’t forget a towel.',
        exampleVi: 'Cậu nên đi giày chắc chắn và không nên quên khăn tắm.',
        badgeClass: 'bg-[#E4F5FF] text-[#07539B]',
      },
    ],
    rulesTitle: '4 mức độ nghĩa cần nắm vững',
    rules: [
      {
        heading: '1. “must” — bắt buộc mạnh',
        detailVi: 'Thường dùng cho quy định quan trọng hoặc lời nhắc quyết đoán.',
        sample: 'We must be outside the school gate before dawn.',
      },
      {
        heading: '2. “mustn’t” — nghiêm cấm',
        detailVi: 'Nghĩa là TUYỆT ĐỐI không được làm.',
        sample: 'You mustn’t cram your whole bedroom into one backpack!',
      },
      {
        heading: '3. “don’t have to” — không bắt buộc',
        detailVi: 'Thầy đã mang sẵn rồi nên các em không cần mang thêm nữa.',
        sample: 'You don’t have to bring extra whistles.',
      },
      {
        heading: '4. “should / shouldn’t” — lời khuyên nhẹ nhàng',
        detailVi: 'Dùng khi gợi ý điều tốt cho bạn bè, không ép buộc.',
        sample: 'Everyone should set two alarms tonight.',
      },
    ],
    table: {
      title: 'So sánh nhanh 4 cụm từ khoá trong Tập 10',
      columns: ['Cấu trúc', 'Nghĩa tiếng Việt', 'Ví dụ ngắn'],
      rows: [
        ['must / have to', 'Phải làm (bắt buộc)', 'Everyone must bring water.'],
        ['mustn’t', 'Không được làm (cấm)', 'You mustn’t oversleep!'],
        ['don’t have to', 'Không cần phải làm', 'You don’t have to bring whistles.'],
        ['should / shouldn’t', 'Nên / không nên làm', 'You should wear sturdy trainers.'],
      ],
    },
    commonMistakes: [
      {
        wrong: 'You must to bring a water bottle.',
        right: 'You must bring a water bottle.',
        whyVi: 'Sau "must" và "should" KHÔNG bao giờ có "to".',
      },
      {
        wrong: 'You mustn’t bring whistles—I already packed mine.',
        right: 'You don’t have to bring whistles—I already packed mine.',
        whyVi: 'Không cấm mang còi, chỉ là không cần thiết → dùng "don’t have to".',
      },
      {
        wrong: 'Should I to pack two pairs of socks?',
        right: 'Should I pack two pairs of socks?',
        whyVi: 'Sau "should" luôn dùng động từ nguyên mẫu không "to".',
      },
    ],
    dialogueExamples: [
      {
        speaker: 'Grace',
        en: 'Definitely! You mustn’t cram your whole bedroom into one backpack—it’s only a day trip!',
        highlight: 'mustn’t cram',
        vi: 'Chắc chắn rồi! Cậu không được nhồi cả phòng ngủ vào một cái balo đâu!',
      },
      {
        speaker: 'Coach Mason',
        en: 'On speakerphone here, squad! You don’t have to bring extra whistles—I’ve already packed mine.',
        highlight: 'don’t have to bring',
        vi: 'Thầy gọi loa ngoài đây! Các em không cần mang thêm còi đâu—thầy xếp sẵn rồi.',
      },
      {
        speaker: 'Leo',
        en: 'And you should wear sturdy trainers—we’ll have to hike across a breezy park path first.',
        highlight: 'should wear',
        vi: 'Và cậu nên đi giày thể thao chắc chắn—tụi mình phải đi bộ qua lối mòn công viên trước.',
      },
      {
        speaker: 'Daniel',
        en: 'Fair enough! Now everyone should set two alarms so nobody oversleeps like Episode One.',
        highlight: 'should set',
        vi: 'Hợp lý đấy! Giờ ai cũng nên đặt hai báo thức để không ai ngủ quên nữa.',
      },
    ],
    quiz: [
      {
        id: 'ep10-q1',
        questionVi: 'Chọn cụm mang nghĩa “không cần thiết”:',
        sentence: 'You _____ bring extra whistles—I already packed mine!',
        options: ['mustn’t', 'don’t have to', 'shouldn’t to', 'must'],
        correctIndex: 1,
        explanationVi: 'Thầy đã mang rồi nên không bắt buộc mang thêm → dùng "don’t have to".',
      },
      {
        id: 'ep10-q2',
        questionVi: 'Chọn từ đúng cho lời khuyên nhẹ nhàng:',
        sentence: 'You _____ wear sturdy trainers for the park path.',
        options: ['should', 'have', 'must to', 'should to'],
        correctIndex: 0,
        explanationVi: 'Đưa ra lời khuyên dùng "should + V nguyên mẫu".',
      },
      {
        id: 'ep10-q3',
        questionVi: 'Chọn động từ đúng sau “mustn’t”:',
        sentence: 'You mustn’t _____ your whole bedroom into one bag!',
        options: ['cramming', 'to cram', 'cram', 'crammed'],
        correctIndex: 2,
        explanationVi: 'Sau "mustn’t" luôn là động từ nguyên mẫu: cram.',
      },
      {
        id: 'ep10-q4',
        questionVi: 'Hoàn thành câu hỏi bắt buộc:',
        sentence: 'Do I really _____ leave my desk lamp at home?',
        options: ['must', 'have to', 'should', 'must to'],
        correctIndex: 1,
        explanationVi: 'Khi câu hỏi bắt đầu bằng "Do I...", phải dùng "have to".',
      },
      {
        id: 'ep10-q5',
        questionVi: 'Chọn câu ĐÚNG nghĩa:',
        sentence: 'Câu nào có nghĩa “không nên quên khăn tắm”?',
        options: [
          'You don’t have to forget a towel.',
          'You shouldn’t forget a towel.',
          'You must forget a towel.',
          'You should to not forget a towel.',
        ],
        correctIndex: 1,
        explanationVi: '"shouldn’t forget" nghĩa là không nên quên.',
      },
    ],
  },
  {
    ep: 11,
    season: 2,
    cambridgeStage: 'Cambridge Key',
    episodeDeckId: 'sitcom-ep11-beach-camp',
    vocabDeckId: 'sitcom-ep11-vocab',
    sceneId: 'beach',
    title: 'Ngữ pháp Tập 11 · Chuyến Dã Ngoại Bãi Biển',
    topicName: 'Mệnh đề quan hệ (who / which / where)',
    summary:
      'Bước sang nền tảng Cambridge Key: nối hai câu ngắn thành một câu giàu thông tin bằng who (chỉ người), which/that (chỉ vật) và where (chỉ nơi chốn).',
    stickerClass: 'bg-[#F6EDFF] text-[#53149A]',
    whenToUseVi:
      'Dùng mệnh đề quan hệ để xác định rõ bạn đang nhắc tới ai (người bạn nhớ mang xẻng), đồ vật nào (chiếc la bàn Finn mang theo) hay nơi chốn nào (băng ghế đá nơi có khắc 3 ngôi sao).',
    goldenTipVi:
      'Chọn đại từ quan hệ trong 1 giây: NGƯỜI → WHO | ĐỒ VẬT → WHICH (hoặc THAT) | NƠI CHỐN (tại nơi đó) → WHERE!',
    structures: [
      {
        label: 'Chỉ NGƯỜI',
        formula: 'danh từ người + who + động từ...',
        exampleEn: 'Everyone who set two alarms deserves a medal!',
        exampleVi: 'Ai đã đặt hai báo thức tối qua đều xứng đáng nhận huy chương!',
        badgeClass: 'bg-[#DFF6F3] text-[#0B7A6F]',
      },
      {
        label: 'Chỉ VẬT',
        formula: 'danh từ vật + which / that + ...',
        exampleEn: 'The compass that Finn brought aligns with true north.',
        exampleVi: 'Chiếc la bàn mà Finn mang theo chỉ đúng hướng bắc.',
        badgeClass: 'bg-[#E4F5FF] text-[#07539B]',
      },
      {
        label: 'Chỉ NƠI CHỐN',
        formula: 'danh từ nơi chốn + where + S + V...',
        exampleEn: 'There’s a flat stone bench where somebody carved three stars!',
        exampleVi: 'Có một băng ghế đá phẳng nơi ai đó khắc ba ngôi sao nhỏ!',
        badgeClass: 'bg-[#F6EDFF] text-[#53149A]',
      },
    ],
    rulesTitle: '4 quy tắc vàng với mệnh đề quan hệ',
    rules: [
      {
        heading: '1. “who” luôn thay cho người',
        detailVi: 'Không dùng "which" khi nói về bạn bè, thầy cô hay người viết thư.',
        sample: 'the teammate who remembered · the person who wrote the letter',
      },
      {
        heading: '2. “which” hoặc “that” thay cho vật',
        detailVi: 'Cả hai đều dùng tự nhiên cho đồ vật, địa điểm được nhắc như sự vật (ngọn hải đăng, miếng đệm cao su).',
        sample: 'the lighthouse that marks the bay · the seal which keeps out sea air',
      },
      {
        heading: '3. “where” thay cho trạng từ nơi chốn',
        detailVi: 'Chỉ dùng "where" khi phía sau là một hành động xảy ra TẠI nơi đó (không cần thêm "there" ở cuối!).',
        sample: 'the park path where they took their photo (KHÔNG có "there")',
      },
      {
        heading: '4. Không lặp lại đại từ thừa',
        detailVi: 'Sau "which / who / that", không giữ lại "it / he / she" vốn đã được thay thế.',
        sample: 'Đúng: the compass that Finn brought. | Sai: the compass that Finn brought it.',
      },
    ],
    table: {
      title: 'Bảng chọn nhanh who / which / where (Tập 11)',
      columns: ['Từ nối', 'Dùng cho', 'Trích dẫn từ Tập 11'],
      rows: [
        ['who', 'Người', 'the teammate who remembered the spade'],
        ['which / that', 'Đồ vật, sự vật', 'a tall pine tree which stands between the dunes'],
        ['where', 'Nơi chốn diễn ra việc', 'a flat stone bench where somebody carved stars'],
      ],
    },
    commonMistakes: [
      {
        wrong: 'The person which wrote the letter is coming tonight.',
        right: 'The person who wrote the letter is coming tonight.',
        whyVi: '"the person" là người nên phải dùng "who", không dùng "which".',
      },
      {
        wrong: 'The compass that Finn brought it works well.',
        right: 'The compass that Finn brought works well.',
        whyVi: '"that" đã thay thế cho "the compass" rồi, bỏ chữ "it" bị thừa.',
      },
      {
        wrong: 'The bench where somebody carved stars there.',
        right: 'The bench where somebody carved stars.',
        whyVi: 'Đã dùng "where" thì không thêm "there" ở cuối câu.',
      },
    ],
    dialogueExamples: [
      {
        speaker: 'Coach Mason',
        en: 'Good morning, Sunny Bay! Everyone who actually set two alarms last night deserves a medal!',
        highlight: 'Everyone who',
        vi: 'Chào buổi sáng Vịnh Nắng! Ai thực sự đặt hai báo thức đều xứng đáng nhận huy chương!',
      },
      {
        speaker: 'Leo',
        en: 'The sea breeze is brilliant! Look—there’s the white lighthouse that marks the northern edge of the bay.',
        highlight: 'lighthouse that marks',
        vi: 'Gió biển tuyệt quá! Nhìn kìa—ngọn hải đăng trắng đánh dấu rìa bắc của vịnh.',
      },
      {
        speaker: 'Emma',
        en: 'We’re following the park path where the first Adventure Club took their group photo ten years ago.',
        highlight: 'path where',
        vi: 'Tụi mình đang đi theo lối mòn công viên nơi CLB đầu tiên chụp ảnh nhóm mười năm trước.',
      },
      {
        speaker: 'Ms. Hana',
        en: 'Keep the capsule dry—the person who wrote the letter inside is visiting our hall tonight!',
        highlight: 'person who wrote',
        vi: 'Giữ hộp khô ráo nhé—người viết lá thư bên trong sẽ ghé hội trường tối nay đấy!',
      },
    ],
    quiz: [
      {
        id: 'ep11-q1',
        questionVi: 'Chọn đại từ quan hệ chỉ người:',
        sentence: 'Who is the teammate _____ remembered the folding spade?',
        options: ['which', 'where', 'who', 'what'],
        correctIndex: 2,
        explanationVi: '"the teammate" là người nên dùng "who".',
      },
      {
        id: 'ep11-q2',
        questionVi: 'Chọn đại từ quan hệ chỉ nơi chốn:',
        sentence: 'There’s a flat stone bench _____ somebody carved three stars.',
        options: ['who', 'where', 'which', 'when'],
        correctIndex: 1,
        explanationVi: 'Phía sau mô tả hành động xảy ra tại băng ghế đá → dùng "where".',
      },
      {
        id: 'ep11-q3',
        questionVi: 'Chọn từ nối đúng cho đồ vật:',
        sentence: 'The seal _____ keeps out salty sea air is still intact!',
        options: ['who', 'where', 'which', 'whose'],
        correctIndex: 2,
        explanationVi: '"The seal" (miếng đệm) là vật nên dùng "which" (hoặc "that").',
      },
      {
        id: 'ep11-q4',
        questionVi: 'Chọn câu không bị lặp từ thừa:',
        sentence: 'Chọn câu ĐÚNG ngữ pháp:',
        options: [
          'The compass that Finn brought it points north.',
          'The compass that Finn brought points north.',
          'The compass who Finn brought points north.',
          'The compass where Finn brought points north.',
        ],
        correctIndex: 1,
        explanationVi: 'Bỏ chữ "it" thừa và dùng "that" cho đồ vật "compass".',
      },
      {
        id: 'ep11-q5',
        questionVi: 'Hoàn thành câu mô tả địa điểm cuối tập:',
        sentence: 'Next stop is the auditorium stage _____ we open the box!',
        options: ['who', 'which', 'where', 'that'],
        correctIndex: 2,
        explanationVi: 'Nói về hành động diễn ra trên sân khấu → dùng "where".',
      },
    ],
  },
  {
    ep: 12,
    season: 2,
    cambridgeStage: 'Cambridge Key',
    episodeDeckId: 'sitcom-ep12-time-capsule',
    vocabDeckId: 'sitcom-ep12-vocab',
    sceneId: 'auditorium',
    title: 'Ngữ pháp Tập 12 · Mở Hộp Thời Gian & Đêm Hội Trường',
    topicName: 'Thì Hiện tại hoàn thành (Present Perfect)',
    summary:
      'Mảnh ghép tổng kết đẹp nhất của hành trình Cambridge Key: nhìn lại mọi kỷ niệm và thành quả từ Tập 1 tới Tập 12 bằng have / has + V3/ed với ever, already, just và yet.',
    stickerClass: 'bg-[#FFF3CC] text-[#B45309]',
    whenToUseVi:
      'Dùng Hiện tại hoàn thành để: (1) khoe kết quả đến bây giờ ("Tụi mình đã hoàn thành hai mùa phiêu lưu!"), (2) hỏi kinh nghiệm ("Bạn đã từng mở hộp thời gian chưa?"), (3) báo tin vừa mới xảy ra ("Finn vừa mở nắp đồng lên rồi!").',
    goldenTipVi:
      'Đừng nhầm với Quá khứ đơn: nếu câu có thời gian cụ thể đã qua (yesterday, last week) → dùng V2. Nếu chỉ nhấn mạnh "đã làm xong / đã từng / chưa kịp" → dùng have/has + V3!',
    structures: [
      {
        label: 'Khẳng định (+)',
        formula: 'S + have / has + (already / just) + V3 / V-ed',
        exampleEn: 'Finn has already lifted the brass lid carefully!',
        exampleVi: 'Finn đã nhẹ nhàng mở chiếc nắp đồng lên rồi!',
        badgeClass: 'bg-[#DFF6F3] text-[#0B7A6F]',
      },
      {
        label: 'Phủ định (−)',
        formula: 'S + haven’t / hasn’t + V3 / V-ed + (... yet)',
        exampleEn: 'Leo hasn’t dropped his whistle once since September!',
        exampleVi: 'Leo chưa làm rơi còi lần nào kể từ tháng Chín tới giờ!',
        badgeClass: 'bg-[#FFE3EE] text-[#C22568]',
      },
      {
        label: 'Nghi vấn (?)',
        formula: 'Have / Has + S + (ever) + V3 / V-ed + (... yet)?',
        exampleEn: 'Has anyone read the tiny message yet?',
        exampleVi: 'Có ai đã đọc dòng nhắn nho nhỏ chưa?',
        badgeClass: 'bg-[#E4F5FF] text-[#07539B]',
      },
    ],
    rulesTitle: '4 từ khoá "vàng" đi cùng Hiện tại hoàn thành',
    rules: [
      {
        heading: '1. “ever” — đã từng bao giờ chưa?',
        detailVi: 'Dùng trong câu hỏi về trải nghiệm từ trước tới nay.',
        sample: 'Have you ever opened a time capsule?',
      },
      {
        heading: '2. “already” & “just” — đã rồi / vừa mới',
        detailVi: 'Đứng giữa have/has và động từ V3/ed trong câu khẳng định.',
        sample: 'Finn has already lifted the lid. · Mr. Sam has just smiled!',
      },
      {
        heading: '3. “yet” — chưa (đứng cuối câu)',
        detailVi: 'Dùng ở cuối câu phủ định hoặc câu hỏi.',
        sample: 'Has anyone read the tiny message yet?',
      },
      {
        heading: '4. “for” (+ khoảng thời gian) & “since” (+ mốc thời gian)',
        detailVi: 'Dùng để đếm độ dài hành trình kéo dài tới tận hiện tại.',
        sample: 'for ten years · since September',
      },
    ],
    table: {
      title: 'Bảng động từ V3 bất quy tắc trong Tập 12',
      columns: ['Nguyên mẫu (V1)', 'Quá khứ (V2)', 'Phân từ 2 (V3)'],
      rows: [
        ['keep', 'kept', 'kept'],
        ['find', 'found', 'found'],
        ['draw', 'drew', 'drawn'],
        ['write', 'wrote', 'written'],
        ['come', 'came', 'come'],
        ['read', 'read /red/', 'read /red/'],
      ],
    },
    commonMistakes: [
      {
        wrong: 'Grace has drew a poster of all sixteen of us.',
        right: 'Grace has drawn a poster of all sixteen of us.',
        whyVi: 'Sau "has" phải dùng cột 3 (V3) là "drawn", không dùng V2 "drew".',
      },
      {
        wrong: 'I have kept this secret since ten years.',
        right: 'I have kept this secret for ten years.',
        whyVi: '"ten years" là khoảng thời gian → dùng "for", còn mốc thời gian (September) dùng "since".',
      },
      {
        wrong: 'We have finished our adventure yesterday.',
        right: 'We finished our adventure yesterday.',
        whyVi: 'Có mốc "yesterday" đã kết thúc → phải dùng Quá khứ đơn.',
      },
    ],
    dialogueExamples: [
      {
        speaker: 'Mr. Whitaker',
        en: 'Good evening, everyone! We have finally arrived on stage with the steel time capsule!',
        highlight: 'have finally arrived',
        vi: 'Chào buổi tối tất cả mọi người! Cuối cùng chúng ta đã lên sân khấu cùng chiếc hộp thời gian!',
      },
      {
        speaker: 'Daniel',
        en: 'Have you ever opened a box that stayed under a tree for ten years?',
        highlight: 'Have you ever opened',
        vi: 'Trước giờ bạn đã từng mở một chiếc hộp nằm dưới gốc cây suốt mười năm chưa?',
      },
      {
        speaker: 'Mr. Sam',
        en: 'Ha! I have kept a secret for ten years—I wrote that letter in the first Adventure Club!',
        highlight: 'have kept ... for ten years',
        vi: 'Ha! Bác đã giữ bí mật suốt mười năm đấy!',
      },
      {
        speaker: 'Ms. Natalie',
        en: 'Congratulations, class! You have finished your first two seasons of English adventures!',
        highlight: 'have finished',
        vi: 'Chúc mừng cả lớp! Các em đã hoàn thành trọn vẹn hai mùa phiêu lưu tiếng Anh rồi đấy!',
      },
    ],
    quiz: [
      {
        id: 'ep12-q1',
        questionVi: 'Chọn đúng dạng V3 của động từ “draw”:',
        sentence: 'Grace has _____ a wonderful poster of all sixteen friends!',
        options: ['drew', 'draw', 'drawn', 'drawing'],
        correctIndex: 2,
        explanationVi: 'Cột 3 (V3) của "draw" là "drawn": has drawn.',
      },
      {
        id: 'ep12-q2',
        questionVi: 'Chọn “for” hoặc “since”:',
        sentence: 'Mr. Sam has kept this sweet secret _____ ten years.',
        options: ['since', 'for', 'ago', 'yet'],
        correctIndex: 1,
        explanationVi: '"ten years" là một khoảng thời gian → dùng "for".',
      },
      {
        id: 'ep12-q3',
        questionVi: 'Điền từ khoá đúng vào cuối câu hỏi:',
        sentence: 'Has anyone read the tiny message _____?',
        options: ['already', 'just', 'ever', 'yet'],
        correctIndex: 3,
        explanationVi: '"yet" luôn đứng cuối câu hỏi / phủ định trong thì Hiện tại hoàn thành.',
      },
      {
        id: 'ep12-q4',
        questionVi: 'Chọn “for” hoặc “since” với mốc thời gian:',
        sentence: 'Leo hasn’t dropped his whistle once _____ September.',
        options: ['for', 'since', 'already', 'never'],
        correctIndex: 1,
        explanationVi: '"September" là mốc thời gian bắt đầu → dùng "since".',
      },
      {
        id: 'ep12-q5',
        questionVi: 'Chọn câu trả lời ngắn đúng:',
        sentence: 'Have you ever opened a time capsule? — No, I _____.',
        options: ['didn’t', 'don’t', 'haven’t', 'wasn’t'],
        correctIndex: 2,
        explanationVi: 'Câu hỏi bắt đầu bằng "Have you...?" thì trả lời ngắn là "No, I haven’t.".',
      },
    ],
  },
];

export const ALL_GRAMMAR_LESSONS: EpisodeGrammarLesson[] = [
  ...SEASON_1_GRAMMAR_LESSONS,
  ...SEASON_2_GRAMMAR_LESSONS,
];

export const GRAMMAR_BY_DECK_ID: Record<string, EpisodeGrammarLesson> = {};
for (const lesson of ALL_GRAMMAR_LESSONS) {
  GRAMMAR_BY_DECK_ID[lesson.episodeDeckId] = lesson;
  GRAMMAR_BY_DECK_ID[lesson.vocabDeckId] = lesson;
}

export function getGrammarLessonForDeck(deckId: string): EpisodeGrammarLesson | null {
  return GRAMMAR_BY_DECK_ID[deckId] ?? null;
}
