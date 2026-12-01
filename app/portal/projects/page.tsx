import FreeCanvas from "@/components/FreeCanvas";

export default function ProjectsPage() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  return <FreeCanvas canvasType="projects" supabaseUrl={supabaseUrl} />;
}
