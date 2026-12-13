import { LoadingScreen } from "@/components/ui/loading-screen";

export default function PhotoboothOrderLoading() {
  return <LoadingScreen fullScreen={false} className="flex-1" label="Menyiapkan photobooth..." />;
}
