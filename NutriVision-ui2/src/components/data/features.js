import {
  ScanLine,
  BrainCircuit,
  HeartPulse,
} from "lucide-react";

const features = [
  {
    id: 1,
    title: "Scan Product",
    description:
      "Scan packaged food using barcode or image recognition.",
    icon: ScanLine,
  },

  {
    id: 2,
    title: "AI Analysis",
    description:
      "Our AI analyzes every ingredient and generates a health score.",
    icon: BrainCircuit,
  },

  {
    id: 3,
    title: "Health Recommendation",
    description:
      "Receive personalized suggestions based on your health profile.",
    icon: HeartPulse,
  },
];

export default features;