"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useState, useTransition, useEffect, KeyboardEvent, useRef } from "react";
import api from "@/lib/api";

export default function FilterBar() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();

  const [q, setQ] = useState(sp.get("q") ?? "");
  const [tipo, setTipo] = useState(sp.get("tipo") ?? "");
  const [ciudad, setCiudad] = useState(sp.get("ciudad") ?? "");
  const [region, setRegion] = useState(sp.get("region") ?? "");
  const [estado, setEstado] = useState(sp.get("estado") ?? "");
  const [etiquetas, setEtiquetas] = useState<any[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>(
    (sp.get("etiquetas") ?? "").split(",").filter(Boolean)
  );
  const [isPending, startTransition] = useTransition();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Sincroniza con URL
  useEffect(() => {
    setQ(sp.get("q") ?? "");
    setTipo(sp.get("tipo") ?? "");
    setCiudad(sp.get("ciudad") ?? "");
    setRegion(sp.get("region") ?? "");
    setEstado(sp.get("estado") ?? "");
    setSelectedTags((sp.get("etiquetas") ?? "").split(",").filter(Boolean));
  }, [sp]);

  // Cerrar dropdown al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Cargar etiquetas desde API
  useEffect(() => {
    api
      .get("/publicaciones/etiquetas")
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : res.data?.data || [];
        setEtiquetas(data);
      })
      .catch((err) => {
        console.error("Error al cargar etiquetas:", err);
        setEtiquetas([]);
      });
  }, []);

  const apply = () => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (tipo) params.set("tipo", tipo);
    if (ciudad) params.set("ciudad", ciudad);
    if (region) params.set("region", region);
    if (estado) params.set("estado", estado);
    if (selectedTags.length > 0)
      params.set("etiquetas", selectedTags.join(","));
    startTransition(() => router.push(`${pathname}?${params.toString()}`));
  };

  const clearAll = () => {
    setQ("");
    setTipo("");
    setCiudad("");
    setRegion("");
    setEstado("");
    setSelectedTags([]);
    startTransition(() => router.push(pathname));
  };

  const onEnter = (e: KeyboardEvent<HTMLInputElement | HTMLSelectElement>) => {
    if (e.key === "Enter") apply();
  };

  const toggleTag = (tagName: string) => {
    setSelectedTags((prev) =>
      prev.includes(tagName)
        ? prev.filter((t) => t !== tagName)
        : [...prev, tagName]
    );
  };

  const removeTag = (tagName: string) => {
    setSelectedTags((prev) => prev.filter((t) => t !== tagName));
  };

  // Etiquetas disponibles que no están seleccionadas
  const availableTags = etiquetas.filter(
    (tag) => !selectedTags.includes(tag.nombre)
  );

  return (
    <section className="rounded-2xl bg-white/80 p-3 sm:p-4 ring-1 ring-gray-200 shadow-sm backdrop-blur">
      <div
        className="
          grid grid-flow-row-dense gap-3
          [grid-template-columns:repeat(auto-fit,minmax(180px,1fr))]
        "
      >
        {/* Buscar - Ancho reducido */}
        <div className="relative">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onEnter}
            placeholder="Buscar por nombre"
            aria-label="Buscar por nombre"
            className="h-11 w-full rounded-xl border border-gray-300 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"
          />
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-gray-400">
            🔎
          </span>
        </div>

        {/* Tipo de trabajo */}
        <select
          value={tipo}
          onChange={(e) => setTipo(e.target.value)}
          onKeyDown={onEnter}
          aria-label="Tipo de trabajo"
          className="h-11 w-full rounded-xl border border-gray-300 px-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Tipo de trabajo</option>
          <option value="necesidad">Necesidad</option>
          <option value="servicio">Servicio</option>
        </select>

        {/* Ciudad */}
        <input
          value={ciudad}
          onChange={(e) => setCiudad(e.target.value)}
          onKeyDown={onEnter}
          placeholder="Ciudad"
          aria-label="Ciudad"
          className="h-11 w-full rounded-xl border border-gray-300 px-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"
        />

        {/* Región */}
        <input
          value={region}
          onChange={(e) => setRegion(e.target.value)}
          onKeyDown={onEnter}
          placeholder="Región"
          aria-label="Región"
          className="h-11 w-full rounded-xl border border-gray-300 px-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"
        />

        {/* Estado */}
        <select
          value={estado}
          onChange={(e) => setEstado(e.target.value)}
          onKeyDown={onEnter}
          aria-label="Estado"
          className="h-11 w-full rounded-xl border border-gray-300 px-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Todos los estados</option>
          <option value="activa">Activa</option>
          <option value="pausada">Pausada</option>
          <option value="cerrada">Cerrada</option>
        </select>

        {/* Selector de Etiquetas - Mismo tamaño que otros campos */}
        <div className="relative z-50" ref={dropdownRef}>
          <button
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="h-11 w-full rounded-xl border border-gray-300 bg-white px-3 text-sm outline-none focus:ring-2 focus:ring-blue-500 flex items-center justify-between hover:bg-gray-50"
            type="button"
          >
            <span className="text-black">
              {selectedTags.length > 0 
                ? `${selectedTags.length} etiqueta${selectedTags.length > 1 ? 's' : ''}`
                : 'Seleccionar etiquetas'}
            </span>
            <svg
              className={`w-4 h-4 transition-transform ${
                isDropdownOpen ? "rotate-180" : ""
              }`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>

          {/* Dropdown menu */}
          {isDropdownOpen && (
            <div className="absolute left-0 top-full mt-2 w-64 max-h-60 overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-xl z-[999]">
              {etiquetas.length === 0 ? (
                <p className="p-3 text-sm text-gray-500">Cargando etiquetas...</p>
              ) : availableTags.length === 0 ? (
                <p className="p-3 text-sm text-gray-500">
                  Todas las etiquetas están seleccionadas
                </p>
              ) : (
                <div className="py-1">
                  {availableTags.map((tag) => (
                    <button
                      key={tag.id_etiqueta}
                      onClick={() => {
                        toggleTag(tag.nombre);
                      }}
                      className="w-full px-4 py-2 text-left text-sm hover:bg-blue-50 transition-colors"
                      type="button"
                    >
                      {tag.nombre}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Etiquetas seleccionadas */}
        {selectedTags.length > 0 && (
          <div className="col-span-full">
            <p className="text-sm font-medium text-gray-600 mb-2">
              Etiquetas seleccionadas:
            </p>
            <div className="flex flex-wrap gap-2">
              {selectedTags.map((tagName) => (
                <div
                  key={tagName}
                  className="group relative inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-gray-300 bg-white text-gray-700 text-sm transition-all hover:bg-blue-600 hover:text-white hover:border-blue-600 hover:pr-8 cursor-pointer"
                >
                  <span>{tagName}</span>
                  <button
                    onClick={() => removeTag(tagName)}
                    className="absolute right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                    type="button"
                    aria-label={`Eliminar ${tagName}`}
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Botones */}
        <div className="col-span-full flex items-center justify-start gap-2 mt-2">
          <button
            onClick={clearAll}
            disabled={isPending}
            className="h-11 rounded-xl border border-gray-300 bg-white px-4 text-sm hover:bg-gray-50 disabled:opacity-60"
            type="button"
          >
            Limpiar
          </button>
          <button
            onClick={apply}
            disabled={isPending}
            className="h-11 rounded-xl bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
            type="button"
          >
            Aplicar
          </button>
        </div>
      </div>
    </section>
  );
}