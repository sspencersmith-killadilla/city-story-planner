export const DEMO_DOMAIN = "demo.commonwire.org";
export const demoEmail = (role: string) => `${role}@${DEMO_DOMAIN}`;
export const isDemoEmail = (email: string | undefined | null) => !!email && email.toLowerCase().endsWith(`@${DEMO_DOMAIN}`);
