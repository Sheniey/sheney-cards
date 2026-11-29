import confetti from "canvas-confetti";
import type { PersonBirthdayData } from "@/types";

export function launchBirthdayConfetti(colors: string[] | null = null, particleCount: number = 150) {
    confetti({
        particleCount: particleCount,
        spread: 100,
        angle: 60,
        origin: { x: 0, y: 1 },
        colors: colors ?? undefined,
    });

    confetti({
        particleCount: particleCount,
        spread: 100,
        angle: 120,
        origin: { x: 1, y: 1 },
        colors: colors ?? undefined,
    });
}

export function launchConfettiForPerson(person: PersonBirthdayData) {
    const confettiColors = person.appearance.theme.complementaryColor ?? null;
    launchBirthdayConfetti(confettiColors);
}
