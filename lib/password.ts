export type PasswordRule = { key: string; label: string; test: (value: string) => boolean };

// Mirrors the backend passwordSchema (12+ chars, upper, lower, number, special).
export const PASSWORD_RULES: PasswordRule[] = [
  { key: "length", label: "At least 12 characters", test: (value) => value.length >= 12 },
  { key: "case", label: "Upper & lowercase letters", test: (value) => /[a-z]/.test(value) && /[A-Z]/.test(value) },
  { key: "number", label: "At least one number", test: (value) => /\d/.test(value) },
  { key: "special", label: "At least one special character", test: (value) => /[^A-Za-z0-9]/.test(value) },
];

export function isStrongPassword(value: string): boolean {
  return PASSWORD_RULES.every((rule) => rule.test(value));
}
