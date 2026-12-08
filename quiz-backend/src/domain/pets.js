export const PET_SPECIES = [
  {
    id: "owl",
    name: "Cú thông thái",
    color: "#818cf8",
    description: "Bạn học kiên nhẫn, luôn tò mò về điều mới.",
  },
  {
    id: "cat",
    name: "Mèo mộng mơ",
    color: "#fb923c",
    description: "Một chút tinh nghịch, một chút chăm chỉ mỗi ngày.",
  },
  {
    id: "fox",
    name: "Cáo lanh lợi",
    color: "#f97316",
    description: "Nhanh trí và thích chinh phục những câu hỏi khó.",
  },
  {
    id: "rabbit",
    name: "Thỏ chăm học",
    color: "#f9a8d4",
    description: "Những bước nhỏ đưa bạn đến một hành trình dài.",
  },
  {
    id: "bear",
    name: "Gấu vững vàng",
    color: "#b08968",
    description: "Bền bỉ cùng bạn qua từng buổi ôn luyện.",
  },
  {
    id: "dragon",
    name: "Rồng khát vọng",
    color: "#34d399",
    description: "Nuôi dưỡng một ngọn lửa ham học thật lớn.",
  },
];
export const XP_PER_CORRECT = 10;
export const PET_THRESHOLDS = [0, 100, 300, 700];
export function petLevel(xp) {
  const stage = PET_THRESHOLDS.reduce(
    (last, value, index) => (xp >= value ? index : last),
    0,
  );
  return {
    level: stage + 1,
    stage,
    nextLevelXp: PET_THRESHOLDS[stage + 1] ?? null,
    levelStartXp: PET_THRESHOLDS[stage],
  };
}
export function rewardXp(count) {
  return count * XP_PER_CORRECT;
}
export function presentPet(pet) {
  return {
    id: pet.id,
    species: pet.species,
    xp: pet.xp,
    adoptedAt: pet.createdAt,
    ...petLevel(pet.xp),
  };
}
