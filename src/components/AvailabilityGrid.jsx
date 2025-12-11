import React, { useState } from "react";
import "./AvailabilityGrid.css";
import { useAuth } from "../context/AuthContext";

// Expected data shape:
// data = { date: 'YYYY-MM-DD', weekday: 'senin', hours: ['08:00', ... '21:00'], rooms: [{ id, nama_ruangan, kode_ruangan, jenis_ruangan, slots: { '08:00': true, ... } }] }

export default function AvailabilityGrid({ data, onSlotClick }) {
  if (!data) return null;

  const { hours = [], rooms = [], date } = data;
  const { user } = useAuth();

  // Assumption: jurusanId '1' corresponds to Teknik Sipil. Only users from
  // the Sipil department should see the "Lab Sipil" room. If your app uses a
  // different id mapping, update the value below or provide a department name
  // check instead.
  const isSipilUser = user?.jurusanId === 1;

  const visibleRooms = rooms.filter((r) => {
    const name = (r.nama_ruangan || "").toLowerCase();
    const isLabSipil = name.includes("lab sipil") || (r.kode_ruangan || "").toLowerCase().includes("ls") || (r.kode_ruangan || "").toLowerCase().includes("r-ls");
    if (isLabSipil && !isSipilUser) return false;
    return true;
  });

  // Build CSS grid template columns: first column fixed for hour labels, then flexible columns
  // so the room columns shrink/grow to fit available width and minimize horizontal scrolling.
  // Use minmax to allow sensible minimum and flexible maximum.
  // Use a slightly smaller minimum so many rooms can fit; if total min widths
  // still exceed the container we allow horizontal scrolling instead of letting
  // the grid visually overflow the parent card.
  const columnDefs = ["120px", ...visibleRooms.map(() => "minmax(80px, 1fr)")].join(" ");

  return (
    <div className="availability-grid-container">
      <div className="availability-header">
        <div className="availability-date">
          Ketersediaan untuk: <strong>{date}</strong>
        </div>
        <div className="availability-legend">
          <span className="legend-item pending" /> Pending
          <span className="legend-item occupied" /> Dipakai
          <span className="legend-item available" /> Kosong
        </div>
      </div>

      <div className="availability-grid" style={{ gridTemplateColumns: columnDefs }}>
        {/* header row: empty corner + room headers */}
        <div className="header-cell time-header">Jam</div>
        {visibleRooms.map((room) => (
          <div key={room.id} className="header-cell room-header">
            <div className="room-code">{room.kode_ruangan}</div>
            <div className="room-name">{room.nama_ruangan}</div>
            <div className="room-type">{room.jenis_ruangan}</div>
          </div>
        ))}

        {/* rows: each hour label + cells per room */}
        {hours.map((hour, rowIndex) => (
          <React.Fragment key={hour}>
            <div className="time-cell">{hour}</div>
            {visibleRooms.map((room) => {
              // slotValue may be a boolean (true = available, false = occupied)
              // or a string representing status from backend: 'PENDING', 'DISETUJUI', 'DITOLAK'
              const slotValue = room.slots && room.slots[hour];

              // normalize slot into structured object for easier rendering
              let normalized = { status: "AVAILABLE", source: null, detail: null };

              if (slotValue === undefined || slotValue === null) {
                normalized.status = "EMPTY";
              } else if (typeof slotValue === "string") {
                normalized.status = slotValue.toUpperCase();
              } else if (typeof slotValue === "boolean") {
                normalized.status = slotValue ? "AVAILABLE" : "DISETUJUI"; // false -> occupied
              } else if (typeof slotValue === "object") {
                normalized.status = (slotValue.status || "DISETUJUI").toUpperCase();
                normalized.source = slotValue.source || null;
                normalized.detail = slotValue.detail || null;
              }

              let cssStatus = "available";
              let label = "Kosong";
              if (normalized.status === "PENDING") {
                cssStatus = "pending";
                label = "Pending";
              } else if (normalized.status === "DISETUJUI" || normalized.status === "APPROVED") {
                cssStatus = "occupied";
                label = "Terpakai";
              } else if (normalized.status === "EMPTY") {
                cssStatus = "empty";
                label = "Kosong";
              } else {
                cssStatus = "available";
                label = "Kosong";
              }

              const isClickable = cssStatus === "available";

              return (
                <SlotCell
                  key={`${room.id}-${hour}`}
                  room={room}
                  hour={hour}
                  rowIndex={rowIndex}
                  status={cssStatus}
                  label={label}
                  isClickable={isClickable}
                  onClick={() => isClickable && onSlotClick && onSlotClick(room, hour)}
                  detail={normalized.detail}
                  source={normalized.source}
                />
              );
            })}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}

function SlotCell({ room, hour, rowIndex, status, label, isClickable, onClick, detail, source }) {
  const [hover, setHover] = useState(false);
  const [placement, setPlacement] = useState("top");
  const cellRef = React.useRef(null);

  const handleKeyDown = (e) => {
    if ((e.key === "Enter" || e.key === " ") && isClickable) onClick && onClick();
  };

  const handleMouseEnter = () => {
    try {
      const el = cellRef.current;
      if (el && typeof window !== "undefined") {
        const rect = el.getBoundingClientRect();
        const viewportH = window.innerHeight || document.documentElement.clientHeight;
        const tooltipEstimate = 180; // px - a bit larger to be safer
        const spaceAbove = rect.top;
        const spaceBelow = viewportH - rect.bottom;

        // If this is one of the top 3 rows, force bottom placement so popup is visible
        if (typeof rowIndex === "number" && rowIndex >= 0 && rowIndex <= 2) {
          setPlacement("bottom");
        } else {
          // Prefer bottom if not enough space above or there's more room below
          if (spaceAbove < tooltipEstimate && spaceBelow >= tooltipEstimate) {
            setPlacement("bottom");
          } else if (spaceBelow < tooltipEstimate && spaceAbove >= tooltipEstimate) {
            setPlacement("top");
          } else {
            // when both sides have enough space pick the side with more room
            setPlacement(spaceBelow >= spaceAbove ? "bottom" : "top");
          }
        }
      }
    } catch (err) {
      setPlacement("top");
    }
    setHover(true);
  };

  const handleMouseLeave = () => {
    setHover(false);
  };

  // Helper: format an ISO datetime string using UTC components so stored
  // UTC times (ending with Z) display their hour as-is instead of being
  // converted to the client's local timezone. This keeps booking times
  // aligned with the schedule grid which is produced in local/UTC-aligned
  // hours.
  const formatTimeUsingUTC = (iso) => {
    if (!iso) return "";
    try {
      const d = new Date(iso);
      // Use Intl to format in the UTC timeZone so we preserve the stored hour
      return new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", timeZone: "UTC" }).format(d);
    } catch (e) {
      return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    }
  };

  return (
    <div
      ref={cellRef}
      role={isClickable ? "button" : "group"}
      aria-label={`Slot ${room.nama_ruangan} ${hour} ${label}`}
      tabIndex={isClickable ? 0 : -1}
      className={`slot-cell ${status}`}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {label}
      {/* Tooltip: show when occupied and there is detail */}
      {hover && detail && (
        <div className={`slot-tooltip ${placement}`} role="tooltip">
          {source === "JADWAL" ? (
            <div>
              <div className="tt-title">Mata Kuliah: {detail.nama_matkul}</div>
              <div>Dosen: {detail.dosen_pengampu}</div>
              <div>
                Jam: {detail.mulai} - {detail.selesai}
              </div>
              <div>Kode: {detail.kode_matkul}</div>
            </div>
          ) : (
            <div>
              <div className="tt-title">Tujuan: {detail.tujuan}</div>
              {detail.jenisPeminjaman === "JAM_PENGGANTI" && detail.matkulPengganti && (
                <div>
                  Matkul Pengganti: {detail.matkulPengganti} ({detail.dosenPengampu})
                </div>
              )}
              {detail.waktuMulai && detail.waktuSelesai && (
                <div>
                  Jam: {detail.waktuMulaiLocal || formatTimeUsingUTC(detail.waktuMulai)} - {detail.waktuSelesaiLocal || formatTimeUsingUTC(detail.waktuSelesai)}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
