import { AuthShell } from "@/components/auth-shell";

// Frame for the shopper sign-in, sign-up and password pages.
// The "(account-auth)" folder groups them without adding to the URL.

export default function AccountAuthLayout({ children }: LayoutProps<"/">) {
  return (
    <AuthShell
      eyebrow="YOUR ACCOUNT"
      title={
        <>
          Wear your heritage <em className="font-medium text-gold">in gold.</em>
        </>
      }
      text="Save your details for faster checkout and keep track of every order."
      image={{ src: "/images/hero.jpg", alt: "" }}
    >
      {children}
    </AuthShell>
  );
}
