import FreeCanvas from "@/components/FreeCanvas";

export default function IdeasPage() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  return <FreeCanvas canvasType="ideas" supabaseUrl={supabaseUrl} />;
}
