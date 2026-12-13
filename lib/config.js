// One place for the settings you will change for your college.
export const COLLEGE_NAME = process.env.COLLEGE_NAME || "Our College";
// Times are shown in the campus time zone, not the server time zone.
export const TIME_ZONE = "Asia/Kolkata";
// Only this email domain can sign up. Change it in .env.local.
export const COLLEGE_DOMAIN = (process.env.COLLEGE_DOMAIN || "anurag.edu.in")
  .trim()
  .replace(/^@/, "")
  .toLowerCase();

export const CATEGORIES = [
  "Electronics",
  "Phone",
  "ID card / Documents",
  "Bag",
  "Keys",
  "Wallet / Money",
  "Books / Notes",
  "Clothing",
  "Jewellery",
  "Other",
];
