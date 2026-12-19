import type { Metadata } from "next";
import { ForgotForm } from "@/components/password-forms";

export const metadata: Metadata = { title: "Reset password · Vlynah Afriq Wears" };

export default function ForgotPasswordPage() {
  return <ForgotForm kind="customer" />;
}
