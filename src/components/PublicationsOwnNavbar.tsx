"use client";

import { useState } from "react";

type View =
  | "mis-publicaciones"
  | "mis-postulaciones"
  | "postulaciones"
  | "crear-publicacion";

interface PublicationsOwnNavbarProps {
  onViewChange?: (view: View) => void;
  defaultView?: View;
}

export default function PublicationsOwnNavbar({
  onViewChange,
  defaultView = "mis-publicaciones",
}: PublicationsOwnNavbarProps) {
  const [activeView, setActiveView] = useState<View>(defaultView);

  const handleViewChange = (view: View) => {
    setActiveView(view);
    onViewChange?.(view);
  };

  const navItems: { id: View; label: string; disabled?: boolean }[] = [
    { id: "mis-publicaciones", label: "Mis Publicaciones" },
    { id: "mis-postulaciones", label: "Mis Postulaciones" },
    { id: "postulaciones", label: "Postulaciones", disabled: true },
    { id: "crear-publicacion", label: "Crear Publicación" },
  ];

  return (
    <nav className="bg-white shadow-md rounded-lg p-2 mb-8">
      <div className="flex flex-wrap gap-2">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => !item.disabled && handleViewChange(item.id)}
            disabled={item.disabled}
            className={`
              px-6 py-3 rounded-lg font-medium transition-all duration-200
              ${
                activeView === item.id
                  ? "bg-blue-600 text-white shadow-lg"
                  : item.disabled
                  ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200 hover:shadow-md"
              }
            `}
            type="button"
          >
            {item.label}
          </button>
        ))}
      </div>
    </nav>
  );
}
