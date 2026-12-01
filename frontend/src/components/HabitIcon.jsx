import {
  Target,
  Droplets,
  BookOpen,
  Dumbbell,
  Code,
  Heart,
  Moon,
  Leaf,
} from "lucide-react";

// Habit icons are saved by name ("Target", "Droplets", ...).
// Anything else (an emoji from older data, for example) is shown as plain text.
const ICONS = { Target, Droplets, BookOpen, Dumbbell, Code, Heart, Moon, Leaf };

export default function HabitIcon({ name, size = 20, className = "" }) {
  const Icon = ICONS[name];

  if (Icon) {
    return <Icon size={size} className={className} aria-hidden="true" />;
  }

  return (
    <span className={className} aria-hidden="true">
      {name || "🎯"}
    </span>
  );
}
