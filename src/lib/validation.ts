import { z } from "zod";

export const signInSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export const signUpSchema = z
  .object({
    role: z.enum(["pro", "client"]),
    name: z.string().trim().min(2, "Please enter your full name."),
    email: z.string().email("Please enter a valid email address."),
    password: z.string().min(8, "Use at least 8 characters for your password."),
    confirmPassword: z.string(),
    acceptedTerms: z.boolean().refine((v) => v, "Please confirm the terms to continue."),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export const resetPasswordSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
});

export const onboardingSchema = z.object({
  name: z.string().trim().min(2, "Please enter your display name."),
  company: z.string().trim().max(80).optional().or(z.literal("")),
  title: z.string().trim().max(80).optional().or(z.literal("")),
  timezone: z.string().min(1),
  defaultVoiceLanguage: z.string().min(1),
});

export const createProjectSchema = z.object({
  title: z.string().trim().min(3, "Give your project a clear title (at least 3 characters).").max(90),
  type: z.string().min(1, "Select a project type."),
  description: z.string().trim().min(10, "Add a short summary so everyone has context.").max(500),
  targetDueDate: z.string().min(1, "Choose a target delivery date."),
  includedRevisionRounds: z.coerce.number().int().min(0).max(10),
  briefOwner: z.enum(["client", "pro", "collaborative"]),
  inviteClientNow: z.boolean(),
  clientName: z.string().trim().optional().or(z.literal("")),
  clientEmail: z.string().trim().optional().or(z.literal("")),
  inviteNote: z.string().trim().max(300).optional().or(z.literal("")),
}).superRefine((data, ctx) => {
  if (data.inviteClientNow) {
    if (!data.clientName || data.clientName.length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["clientName"],
        message: "Enter the client's name.",
      });
    }
    const emailCheck = z.string().email().safeParse(data.clientEmail);
    if (!emailCheck.success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["clientEmail"],
        message: "Enter a valid client email address.",
      });
    }
  }
});

export const inviteClientSchema = z.object({
  name: z.string().trim().min(2, "Enter the client's name."),
  email: z.string().email("Enter a valid email address."),
  firstStep: z.enum(["submit_brief", "review_brief"]),
  note: z.string().trim().max(300).optional().or(z.literal("")),
});

export const changeRequestSchema = z.object({
  title: z.string().trim().min(4, "Give this request a brief, clear title.").max(120),
  description: z.string().trim().min(12, "Describe what you would like added or changed.").max(2000),
  contextNote: z.string().trim().max(500).optional().or(z.literal("")),
  requestedDueDate: z.string().optional().or(z.literal("")),
  affectedReqIds: z.array(z.string()),
});

export const feedbackSchema = z.object({
  kind: z.enum(["correction", "included_revision"]),
  body: z.string().trim().min(6, "Share a few details so the fix is crystal clear.").max(1500),
});
