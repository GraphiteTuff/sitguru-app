import AccountLifecycleRequests from "./AccountLifecycleRequests";

// Keep legacy imports on the same reviewed, authenticated request workflow.
export default function DeleteAccountFlow({ isGuru = false }: { isGuru?: boolean }) {
  return <AccountLifecycleRequests isGuru={isGuru} />;
}
