import { LoadingScreen } from "@/components/ui/loading-screen";

export default function PhotoboothPaymentLoading() {
  return <LoadingScreen fullScreen={false} className="flex-1" label="Menyiapkan pembayaran QRIS..." />;
}
