"use client";

import ChatSidebar from "../../components/ChatSideBar";
import RegisterHelp from "@/components/RegisterHelp";

export default function ChatPage() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100 p-6">
      <div className="w-full max-w-6xl h-[85vh] shadow-sm rounded-2xl overflow-hidden bg-white">
        <ChatSidebar />
        <RegisterHelp
          steps={[
            {
              title: "Tus conversaciones",
              content: (
                <div>
                  <p>
                    Aquí encontrarás todos los chats activos de tu sesión, ordenados por fecha de última actividad.
                  </p>
                  <p style={{ marginTop: 12 }}>
                    Desde aquí puedes comunicarte directamente con empleadores o trabajadores para coordinar detalles sobre las publicaciones.
                  </p>
                </div>
              ),
            },
            {
              title: "Usar el chat",
              content: (
                <div>
                  <p>Selecciona cualquier conversación de la lista para ver los mensajes.</p>
                  <p style={{ marginTop: 12 }}>
                    En la ventana de chat podrás:
                  </p>
                  <ul style={{ marginTop: 8, marginLeft: 20 }}>
                    <li>Ver el historial completo de mensajes</li>
                    <li style={{ marginTop: 6 }}>Enviar nuevos mensajes</li>
                    <li style={{ marginTop: 6 }}>Compartir detalles sobre el trabajo o servicio</li>
                  </ul>
                </div>
              ),
            }
          ]}
        />
      </div>
    </div>
  );
}