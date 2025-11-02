"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import PublicationCard from "@/components/PublicationCard";
import MyPostulationCard from "@/components/MyPostulationCard";
import PostulationFilterbar from "@/components/PublicationsOwnFilterbar";
import PublicationsOwnNavbar from "@/components/PublicationsOwnNavbar";
import CreatePublicationCard from "@/components/CreatePublicationCard";

type View =
  | "mis-publicaciones"
  | "mis-postulaciones"
  | "postulaciones"
  | "crear-publicacion";

export default function Page() {
  const [currentView, setCurrentView] = useState<View>("mis-publicaciones");
  const searchParams = useSearchParams();

  // Convertir searchParams a objeto para pasar a PublicationCard
  const getSearchParamsObject = () => {
    const params: Record<string, string> = {};
    
    // Mapear los parámetros con prefijo p_ a los nombres originales
    const q = searchParams.get("p_q");
    const tipo = searchParams.get("p_tipo");
    const estado = searchParams.get("p_estado");
    const fecha = searchParams.get("p_fecha");
    const etiquetas = searchParams.get("p_etiquetas");
    
    if (q) params.q = q;
    if (tipo) params.tipo = tipo;
    if (estado) params.estado = estado;
    if (fecha) params.fecha = fecha;
    if (etiquetas) params.etiquetas = etiquetas;
    
    return params;
  };

  const renderContent = () => {
    switch (currentView) {
      case "mis-publicaciones":
        return (
          <section className="space-y-6">
            <h1 className="text-3xl font-bold text-blue-600 text-center">
              Mis publicaciones
            </h1>
            
            {/* Filtro contextual para publicaciones */}
            <div className="relative z-50">
              <PostulationFilterbar mode="publicaciones" />
            </div>
            
            <div className="relative z-10 space-y-4">
              <PublicationCard 
                searchParams={getSearchParamsObject()} 
                scope="mine" 
              />
            </div>
          </section>
        );

      case "mis-postulaciones":
        return (
          <section className="space-y-6">
            <h2 className="text-3xl font-bold text-blue-600 text-center">
              Mis postulaciones
            </h2>
            
            {/* Filtro contextual para postulaciones */}
            <div className="relative z-50">
              <PostulationFilterbar mode="postulaciones" />
            </div>
            
            <div className="relative z-10 space-y-4">
              <MyPostulationCard />
            </div>
          </section>
        );

      case "postulaciones":
        return (
          <section className="space-y-6">
            <h2 className="text-3xl font-bold text-blue-600 text-center">
              Postulaciones
            </h2>
            <p className="text-center text-gray-500">
              Esta sección estará disponible próximamente
            </p>
          </section>
        );

      case "crear-publicacion":
        return (
          <section className="space-y-6">
            <CreatePublicationCard />
          </section>
        );

      default:
        return null;
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 py-12 px-6 sm:px-12 lg:px-24">
      <PublicationsOwnNavbar
        onViewChange={setCurrentView}
        defaultView="mis-publicaciones"
      />
      {renderContent()}
    </main>
  );
}