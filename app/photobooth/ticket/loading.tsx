import { LoadingScreen } from "@/components/ui/loading-screen";

export default function PhotoboothTicketLoading() {
  return <LoadingScreen fullScreen={false} className="flex-1" label="Memuat tiket photobooth..." />;
}
