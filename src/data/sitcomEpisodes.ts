import { type ActorId } from './castActors';
import { type SceneId } from './sceneDirector';

export const SITCOM_ENABLED = false;

export function isSitcomDeckId(deckId: string): boolean {
  return deckId.startsWith('sitcom-');
}

export interface SitcomEpisodeEntry {
  ep: number;
  season: 1 | 2;
  cambridgeStage: string;
  grammarTopic: string;
  title: string;
  shortTitle: string;
  summary: string;
  episodeDeckId: string;
  vocabDeckId: string;
  vocabCount: number;
  sceneId: SceneId;
  featuredActors: ActorId[];
  stickerClass: string;
  tiltClass: string;
}

export function buildEpisodeWatchPath(episodeDeckId: string): string {
  return `/deck/${episodeDeckId}?mode=video&style=cartoon&autoplay=1`;
}

export function buildEpisodeGrammarPath(episodeDeckId: string): string {
  return `/deck/${episodeDeckId}?mode=grammar`;
}

export const SEASON_1_EPISODES: SitcomEpisodeEntry[] = [
  {
    ep: 1,
    season: 1,
    cambridgeStage: 'Starters',
    grammarTopic: 'Động từ “to be” (am / is / are)',
    title: 'Ngày Khai Giảng & Chiếc Cặp Lạ',
    shortTitle: 'Tập 1: Khai Giảng',
    summary: 'Cổng trường → Lớp học · Chào hỏi & đồ dùng học tập · Ms. Natalie, Daniel, Grace, Oliver & Mr. Sam',
    episodeDeckId: 'sitcom-ep1-opening-day',
    vocabDeckId: 'sitcom-ep1-vocab',
    vocabCount: 14,
    sceneId: 'school_gate',
    featuredActors: ['msnhu', 'daniel', 'grace', 'oliver', 'sam'],
    stickerClass: 'bg-[#DFF6F3] text-[#0B7A6F]',
    tiltClass: '-rotate-[2deg]',
  },
  {
    ep: 2,
    season: 1,
    cambridgeStage: 'Starters',
    grammarTopic: 'Động từ khuyết thiếu can / can’t',
    title: 'Ngày Hội Câu Lạc Bộ Tài Năng',
    shortTitle: 'Tập 2: Ngày Hội CLB',
    summary: 'Phòng CLB · Sở thích & khả năng · Mở khoá Finn & Ms. Claire',
    episodeDeckId: 'sitcom-ep2-club-fair',
    vocabDeckId: 'sitcom-ep2-vocab',
    vocabCount: 14,
    sceneId: 'hobbies',
    featuredActors: ['finn', 'claire', 'daniel', 'grace', 'oliver'],
    stickerClass: 'bg-[#FFF3CC] text-[#8A6A00]',
    tiltClass: 'rotate-[1.5deg]',
  },
  {
    ep: 3,
    season: 1,
    cambridgeStage: 'Starters',
    grammarTopic: 'Hiện tại tiếp diễn (am/is/are + V-ing)',
    title: 'Trận Đua Tiếp Sức Sân Trường',
    shortTitle: 'Tập 3: Chạy Tiếp Sức',
    summary: 'Sân thể thao · Hành động đang diễn ra · Mở khoá Leo & Coach Mason',
    episodeDeckId: 'sitcom-ep3-relay-race',
    vocabDeckId: 'sitcom-ep3-vocab',
    vocabCount: 14,
    sceneId: 'sports',
    featuredActors: ['leo', 'mason', 'daniel', 'finn', 'sam'],
    stickerClass: 'bg-[#E4F5FF] text-[#07539B]',
    tiltClass: '-rotate-[1.5deg]',
  },
  {
    ep: 4,
    season: 1,
    cambridgeStage: 'Movers',
    grammarTopic: 'some / any & How many / How much',
    title: 'Chuyến Đi Chợ Sáng Cùng Cả Nhóm',
    shortTitle: 'Tập 4: Đi Chợ Sáng',
    summary: 'Phố chợ · Mua sắm, trái cây & thực phẩm · Mở khoá Emma, Maya & Chloe',
    episodeDeckId: 'sitcom-ep4-fundraiser-market',
    vocabDeckId: 'sitcom-ep4-vocab',
    vocabCount: 14,
    sceneId: 'market',
    featuredActors: ['emma', 'maya', 'chloe', 'oliver', 'leo'],
    stickerClass: 'bg-[#FFE3EE] text-[#C22568]',
    tiltClass: 'rotate-[2deg]',
  },
  {
    ep: 5,
    season: 1,
    cambridgeStage: 'Movers',
    grammarTopic: 'Hiện tại đơn & Trạng từ tần suất',
    title: 'Thói Quen Giờ Ăn Trưa Của Mrs. Rose',
    shortTitle: 'Tập 5: Giờ Ăn Trưa',
    summary: 'Căn-tin · Bữa ăn & thói quen hằng ngày · Mở khoá Mrs. Rose & Mr. Carter',
    episodeDeckId: 'sitcom-ep5-canteen-secret',
    vocabDeckId: 'sitcom-ep5-vocab',
    vocabCount: 14,
    sceneId: 'canteen',
    featuredActors: ['rose', 'carter', 'emma', 'chloe', 'msnhu'],
    stickerClass: 'bg-[#F6EDFF] text-[#53149A]',
    tiltClass: '-rotate-[2deg]',
  },
  {
    ep: 6,
    season: 1,
    cambridgeStage: 'Movers',
    grammarTopic: 'Quá khứ đơn (Past Simple)',
    title: 'Chuyện Hôm Qua Ở Phòng Thí Nghiệm',
    shortTitle: 'Tập 6: Phòng Thí Nghiệm',
    summary: 'Phòng thí nghiệm → Sân thượng · Mở khoá đủ 16/16 với Ms. Hana & Mr. Whitaker',
    episodeDeckId: 'sitcom-ep6-science-fair',
    vocabDeckId: 'sitcom-ep6-vocab',
    vocabCount: 14,
    sceneId: 'science_lab',
    featuredActors: ['hana', 'whitaker', 'msnhu', 'finn', 'grace'],
    stickerClass: 'bg-[#FFF3CC] text-[#B45309]',
    tiltClass: 'rotate-[1.5deg]',
  },
];

export const SEASON_2_EPISODES: SitcomEpisodeEntry[] = [
  {
    ep: 7,
    season: 2,
    cambridgeStage: 'Flyers',
    grammarTopic: 'Quá khứ tiếp diễn (when / while)',
    title: 'Cánh Cổng Khoá Sớm',
    shortTitle: 'Tập 7: Cổng Khoá Sớm',
    summary: 'Cổng trường → Sân trường → Lớp học · Mr. Whitaker, Mr. Sam, Ms. Natalie & nhóm bạn',
    episodeDeckId: 'sitcom-ep7-locked-gate',
    vocabDeckId: 'sitcom-ep7-vocab',
    vocabCount: 14,
    sceneId: 'school_gate',
    featuredActors: ['whitaker', 'sam', 'msnhu', 'daniel', 'oliver'],
    stickerClass: 'bg-[#DFF6F3] text-[#0B7A6F]',
    tiltClass: '-rotate-[2deg]',
  },
  {
    ep: 8,
    season: 2,
    cambridgeStage: 'Flyers',
    grammarTopic: 'So sánh nhất (the -est / the most)',
    title: 'Tấm Bản Đồ Trong Thư Viện Cổ',
    shortTitle: 'Tập 8: Bản Đồ Thư Viện',
    summary: 'Thư viện → Phòng giáo viên · Finn, Grace, Oliver, Ms. Claire & Mr. Carter',
    episodeDeckId: 'sitcom-ep8-library-map',
    vocabDeckId: 'sitcom-ep8-vocab',
    vocabCount: 14,
    sceneId: 'library',
    featuredActors: ['finn', 'grace', 'oliver', 'claire', 'carter'],
    stickerClass: 'bg-[#FFF3CC] text-[#8A6A00]',
    tiltClass: 'rotate-[1.5deg]',
  },
  {
    ep: 9,
    season: 2,
    cambridgeStage: 'Flyers',
    grammarTopic: 'Tương lai gần (be going to)',
    title: 'Kế Hoạch Từ Quán Cà Phê',
    shortTitle: 'Tập 9: Kế Hoạch Đi Biển',
    summary: 'Quán cà phê → Nhà Daniel · Emma, Maya, Chloe, Mrs. Rose & Oliver',
    episodeDeckId: 'sitcom-ep9-cafe-clue',
    vocabDeckId: 'sitcom-ep9-vocab',
    vocabCount: 14,
    sceneId: 'cafe',
    featuredActors: ['emma', 'maya', 'chloe', 'rose', 'daniel'],
    stickerClass: 'bg-[#E4F5FF] text-[#07539B]',
    tiltClass: '-rotate-[1.5deg]',
  },
  {
    ep: 10,
    season: 2,
    cambridgeStage: 'Flyers',
    grammarTopic: 'must / have to / should',
    title: 'Đêm Soạn Vali Đầy Hỗn Loạn',
    shortTitle: 'Tập 10: Đêm Soạn Vali',
    summary: 'Phòng ngủ → Phòng khách · Daniel, Oliver, Grace, Finn, Leo & Coach Mason',
    episodeDeckId: 'sitcom-ep10-sleepover-pack',
    vocabDeckId: 'sitcom-ep10-vocab',
    vocabCount: 14,
    sceneId: 'bedroom',
    featuredActors: ['daniel', 'oliver', 'grace', 'finn', 'leo'],
    stickerClass: 'bg-[#FFE3EE] text-[#C22568]',
    tiltClass: 'rotate-[2deg]',
  },
  {
    ep: 11,
    season: 2,
    cambridgeStage: 'Key',
    grammarTopic: 'Mệnh đề quan hệ (who / which / where)',
    title: 'Chuyến Dã Ngoại Bãi Biển',
    shortTitle: 'Tập 11: Dã Ngoại Biển',
    summary: 'Bãi biển → Công viên · Coach Mason, Leo, Emma, Maya, Chloe & Ms. Hana',
    episodeDeckId: 'sitcom-ep11-beach-camp',
    vocabDeckId: 'sitcom-ep11-vocab',
    vocabCount: 14,
    sceneId: 'beach',
    featuredActors: ['mason', 'leo', 'emma', 'maya', 'hana'],
    stickerClass: 'bg-[#F6EDFF] text-[#53149A]',
    tiltClass: '-rotate-[2deg]',
  },
  {
    ep: 12,
    season: 2,
    cambridgeStage: 'Key',
    grammarTopic: 'Hiện tại hoàn thành (have/has + V3)',
    title: 'Mở Hộp Thời Gian & Đêm Hội Trường',
    shortTitle: 'Tập 12: Hộp Thời Gian',
    summary: 'Hội trường → Sân thượng đêm · Cả 16 nhân vật hội ngộ khép lại hai mùa học',
    episodeDeckId: 'sitcom-ep12-time-capsule',
    vocabDeckId: 'sitcom-ep12-vocab',
    vocabCount: 14,
    sceneId: 'auditorium',
    featuredActors: ['whitaker', 'sam', 'msnhu', 'daniel', 'grace'],
    stickerClass: 'bg-[#FFF3CC] text-[#B45309]',
    tiltClass: 'rotate-[1.5deg]',
  },
];

export const ALL_SITCOM_EPISODES: SitcomEpisodeEntry[] = [
  ...SEASON_1_EPISODES,
  ...SEASON_2_EPISODES,
];

export function getSeasonForDeckId(deckId: string): 1 | 2 {
  const match = ALL_SITCOM_EPISODES.find(
    (item) => item.episodeDeckId === deckId || item.vocabDeckId === deckId
  );
  return match ? match.season : 1;
}
