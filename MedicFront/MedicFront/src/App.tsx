import { useState } from "react";
import axios from "axios";

import "./App.css";
import { PacienteSelector } from "./PacienteSelector";
import { AgregarPacienteModal } from "./AgregarPacienteModal";
import HistoriaClinica from "./HistoriaClinica";

export default function App() {
  const [pantalla, setPantalla] = useState("lista"); 
  const [pacienteSeleccionado, setPacienteSeleccionado] = useState(null);
  const [pacienteIdSeleccionado, setPacienteIdSeleccionado] = useState<string | null>(null);
  const [loadingPaciente, setLoadingPaciente] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<"ok" | "error" | "unknown">("unknown");
  const [connectionMessage, setConnectionMessage] = useState<string | null>(null);

  const isConnError = connectionStatus === "error";

  // ⬅ Cuando seleccionas un paciente en PacienteSelector
  const handleSeleccionPaciente = async (id: string) => {
    setLoadingPaciente(true);
    setError(null);

    try {
      const resp = await axios.get(`http://localhost:8080/api/pacientes/${id}`);
      setPacienteSeleccionado(resp.data);
      setPacienteIdSeleccionado(id);
      setPantalla("historia"); // ⬅ Redirige al componente nuevo
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Error desconocido";
      setError("Error cargando paciente: " + errorMessage);
    } finally {
      setLoadingPaciente(false);
    }
  };

  const handleConnectionChange = (status: "ok" | "error", message?: string) => {
    setConnectionStatus(status);
    setConnectionMessage(message ?? null);
  };

  return (
    <div className="app-shell">
      <div className="topbar">
        <div className="brand">
          <div className="brand-mark">IA</div>
          <div>
            <div>MedicAI</div>
            <div className="tagline">Historias clínicas asistidas por IA</div>
          </div>
        </div>

        <div className={`pill ${isConnError ? "pill-negative" : ""}`}>
          <span className={`status-dot ${isConnError ? "status-dot-negative" : ""}`} />
          {isConnError ? "Motor clínico sin conexión" : "Motor clínico activo"}
        </div>
      </div>

      <div className="content-area">
        {pantalla === "lista" && (
          <>
            <div className="hero">
              <div>
                <h1>Centraliza tus historias clínicas con precisión</h1>
                <p>
                  Selecciona un paciente genera notas inteligentes, descarga la historia clínica con un entorno
                  limpio y confiable.
                </p>
                <div className="hero-actions">
                  <button className="btn btn-primary" onClick={() => setPantalla("agregar")}>
                    + Agregar paciente
                  </button>
                  <div className={`chip ${isConnError ? "chip-negative" : ""}`}>
                    <span className={`status-dot ${isConnError ? "status-dot-negative" : ""}`} />
                    {isConnError ? "IA sin conexión" : "IA lista para validar y redactar"}
                  </div>
                </div>
              </div>
              <div className="badge-ghost">Seguro · Automático · Innovador</div>
            </div>

            {isConnError && (
              <div className="card" style={{ color: "#b4232a", borderColor: "rgba(220,53,69,0.25)" }}>
                No se pudo conectar al motor clínico. {connectionMessage || "Verifica el servicio en localhost:8080."}
              </div>
            )}

            {error && <div className="card" style={{ color: "#c53030" }}>{error}</div>}
            {loadingPaciente && <div className="card">Cargando paciente...</div>}

            <PacienteSelector
              onSelect={handleSeleccionPaciente}
              onAddPaciente={() => setPantalla("agregar")}
              onConnectionChange={handleConnectionChange}
            />
          </>
        )}

        {pantalla === "agregar" && (
          <AgregarPacienteModal
            onClose={() => setPantalla("lista")}
            onSuccess={() => setPantalla("lista")}
          />
        )}

        {pantalla === "historia" && pacienteSeleccionado && (
          <HistoriaClinica
            paciente={pacienteSeleccionado}
            pacienteId={pacienteIdSeleccionado}
            onVolver={() => setPantalla("lista")}
          />
        )}
      </div>
    </div>
  );
}
