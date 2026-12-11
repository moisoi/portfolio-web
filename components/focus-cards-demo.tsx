import { FocusCards } from "@/components/ui/focus-cards";

// Uses the portfolio's own artwork; the live site preserves its richer cards.
export default function FocusCardsDemo() {
  const cards = [
    { title: "Student Sports Hub", src: "assets/projects/bandira-crest.png" },
    { title: "Business Forms Mini App", src: "assets/projects/business-forms.png" },
    { title: "HerCycle", src: "assets/experience/hercycle.png" },
  ];
  return <FocusCards cards={cards} />;
}
