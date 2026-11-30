export const supplementaryEquipment: Record<
  string,
  { name: string; optional: boolean }[]
> = {
  "Smith Machine Squat": [
    { name: "Weight Plates", optional: true },
  ],
  "Smith Machine Bench Press": [
    { name: "Flat Bench", optional: false },
    { name: "Weight Plates", optional: true },
  ],
  "Barbell Back Squat": [
    { name: "Barbells", optional: false },
    { name: "Weight Plates", optional: true },
  ],
  "Cable Triceps Pushdown": [
    { name: "Cable Attachments", optional: false },
  ],
  "Cable Biceps Curl": [
    { name: "Cable Attachments", optional: false },
  ],
  "Decline Dumbbell Bench Press": [
    { name: "Dumbbells", optional: false },
  ],
  "Kettlebell Swing": [
    { name: "Kettlebells", optional: false },
  ],
  "Seated Shoulder Press": [
    { name: "Dumbbells", optional: false },
  ],
  "Preacher Curl": [
    { name: "EZ Curl Bars", optional: false },
    { name: "Weight Plates", optional: true },
  ],
};
