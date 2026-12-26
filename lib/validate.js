export const isEmail = (v) =>
   /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((v || "").trim());

export const isPhone = (v) => {
   const s = (v || "").trim();
   const digits = s.replace(/\D/g, "");
   return (
      /^\+?[\d\s\-()]+$/.test(s) && digits.length >= 8 && digits.length <= 15
   );
};

export const phoneKey = (v) => (v || "").replace(/\D/g, "").slice(-10);

export const passportKey = (v) =>
   (v || "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "");

export const isPassport = (v) => /^[A-Z0-9]{6,15}$/.test(passportKey(v));

export const isName = (v) =>
   /^[\p{L}][\p{L}\s.'-]{1,59}$/u.test((v || "").trim());

export const slugify = (v) =>
   (v || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

export const todayStr = () => {
   const d = new Date();
   return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 10);
};

export const nowDateTimeLocal = () => {
   const d = new Date();
   return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
};

export function fileError(file) {
   if (!file) return "Choose a file first.";
   if (file.size > 10 * 1024 * 1024) return "File is larger than 10 MB.";
   const ok =
      /^(image\/|application\/pdf$|application\/msword$|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document$)/.test(
         file.type,
      );
   return ok ? "" : "Only PDF, Word or image files are allowed.";
}

export function authMessage(err) {
   const m = {
      "auth/invalid-credential": "Incorrect email or password.",
      "auth/wrong-password": "Incorrect email or password.",
      "auth/user-not-found": "Incorrect email or password.",
      "auth/invalid-email": "That email address isn't valid.",
      "auth/email-already-in-use":
         "An account with this email already exists. Try logging in.",
      "auth/weak-password":
         "Password is too weak. Use at least 8 characters with a letter and a number.",
      "auth/too-many-requests":
         "Too many attempts. Please wait a few minutes and try again.",
      "auth/network-request-failed":
         "Network problem. Check your connection and try again.",
      "auth/user-disabled": "This account has been disabled. Contact Axxon.",
   };
   return m[err?.code] || "Something went wrong. Please try again.";
}
