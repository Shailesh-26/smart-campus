import { useEffect, useState } from "react";
import { authFetch } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import BookRoomModal from "../components/BookRoomModal";

const AMENITY_ICONS = {
  PROJECTOR: "📽️",
  WHITEBOARD: "📋",
  AC: "❄️",
  TV_SCREEN: "📺",
  VIDEO_CONFERENCING: "🎥",
  SMART_BOARD: "🖥️",
  COMPUTER_LAB: "💻",
};
const AMENITY_LABELS = {
  PROJECTOR: "Projector",
  WHITEBOARD: "Whiteboard",
  AC: "AC",
  TV_SCREEN: "TV Screen",
  VIDEO_CONFERENCING: "Video Conf.",
  SMART_BOARD: "Smart Board",
  COMPUTER_LAB: "Computer Lab",
};
const ALL_AMENITIES = Object.keys(AMENITY_ICONS);

function Rooms() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [rooms, setRooms] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({ roomNumber: "", capacity: "", amenities: [] });
  const [editingId, setEditingId] = useState(null);
  const [maintenanceLoading, setMaintenanceLoading] = useState(null);

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [minCapacity, setMinCapacity] = useState("");
  const [sortBy, setSortBy] = useState("roomNumber");
  const [availabilityFilter, setAvailabilityFilter] = useState("ALL");
  const [amenityFilter, setAmenityFilter] = useState([]);

  const [bookingRoom, setBookingRoom] = useState(null);
  const [myWaitlistRoomIds, setMyWaitlistRoomIds] = useState(new Set());

  // ✅ NEW: custom delete-confirmation modal state, replacing window.confirm
  const [deletingRoom, setDeletingRoom] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [roomData, bookingData, waitlistData] = await Promise.all([
        authFetch("/rooms"),
        user?.role === "ADMIN" ? authFetch("/bookings") : authFetch("/bookings/my"),
        authFetch("/waitlist/my")
      ]);
      setRooms(roomData ?? []);
      setBookings(bookingData ?? []);
      setMyWaitlistRoomIds(new Set((waitlistData ?? []).map((w) => w.room.id)));
    } catch (err) {
      showToast(err.message || "Failed to load rooms", "error");
    } finally {
      setLoading(false);
    }
  };

  const isRoomBusy = (roomId) => {
    const now = new Date();
    return bookings.some((b) => {
      const start = new Date(b.startTime);
      const end = new Date(b.endTime);
      return b.room.id === roomId && b.status === "APPROVED" && start <= now && end >= now;
    });
  };

  const getBusyUntil = (roomId) => {
    const now = new Date();
    const active = bookings.find((b) => {
      const start = new Date(b.startTime);
      const end = new Date(b.endTime);
      return b.room.id === roomId && b.status === "APPROVED" && start <= now && end >= now;
    });
    return active?.endTime || null;
  };

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const toggleAmenity = (amenity) => {
    setFormData((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter((a) => a !== amenity)
        : [...prev.amenities, amenity]
    }));
  };
  const toggleAmenityFilter = (amenity) => {
    setAmenityFilter((prev) =>
      prev.includes(amenity) ? prev.filter((a) => a !== amenity) : [...prev, amenity]
    );
  };

  const cancelEdit = () => { setEditingId(null); setFormData({ roomNumber: "", capacity: "", amenities: [] }); };
  const resetFilters = () => {
    setSearch(""); setMinCapacity(""); setSortBy("roomNumber");
    setAvailabilityFilter("ALL"); setAmenityFilter([]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        roomNumber: formData.roomNumber,
        capacity: Number(formData.capacity),
        amenities: formData.amenities
      };
      if (editingId) {
        await authFetch(`/rooms/${editingId}`, { method: "PUT", body: JSON.stringify(payload) });
        showToast("Room updated successfully!", "success");
      } else {
        await authFetch("/rooms", { method: "POST", body: JSON.stringify(payload) });
        showToast("Room created successfully!", "success");
      }
      setFormData({ roomNumber: "", capacity: "", amenities: [] });
      setEditingId(null);
      loadAll();
    } catch (err) {
      showToast(err.message || "Failed to save room", "error");
    }
  };

  // ✅ FIX (#1): defensive fallback — room.amenities could theoretically be
  // missing/undefined; spreading it directly threw a silent TypeError that
  // aborted this handler before setEditingId/setFormData ever ran, making
  // the Edit button look completely dead.
  const handleEdit = (room) => {
    setEditingId(room.id);
    setFormData({
      roomNumber: room.roomNumber,
      capacity: room.capacity,
      amenities: Array.isArray(room.amenities) ? [...room.amenities] : []
    });
    document.querySelector("main")?.scrollTo({ top: 0, behavior: "smooth" });
  };

  // ✅ FIX (#1): native confirm() replaced with a custom modal (see bottom of component)
  const confirmDelete = async () => {
    if (!deletingRoom) return;
    setDeleteLoading(true);
    try {
      await authFetch(`/rooms/${deletingRoom.id}`, { method: "DELETE" });
      showToast("Room deleted successfully!", "success");
      setDeletingRoom(null);
      loadAll();
    } catch (err) {
        showToast(
          err.response?.data?.message ||
          err.message ||
          "Cannot delete this room because it has booking history.",
          "error"
        );  
      } finally {
      setDeleteLoading(false);
    }
  };

  const handleMaintenance = async (room) => {
    const block = !room.underMaintenance;
    setMaintenanceLoading(room.id);
    try {
      await authFetch(`/rooms/${room.id}/maintenance?block=${block}`, { method: "PUT" });
      showToast(
        block ? `Room ${room.roomNumber} blocked for maintenance` : `Room ${room.roomNumber} is now available`,
        block ? "info" : "success"
      );
      loadAll();
    } catch (err) {
      showToast(err.message || "Failed to update maintenance status", "error");
    } finally {
      setMaintenanceLoading(null);
    }
  };

  const joinWaitlist = async (room) => {
    try {
      await authFetch(`/waitlist/room/${room.id}`, { method: "POST" });
      showToast(`Joined the waitlist for Room ${room.roomNumber}`, "success");
      setMyWaitlistRoomIds((prev) => new Set(prev).add(room.id));
    } catch (err) {
      showToast(err.message || "Failed to join waitlist", "error");
    }
  };

  const leaveWaitlist = async (room) => {
    try {
      await authFetch(`/waitlist/room/${room.id}`, { method: "DELETE" });
      showToast(`Left the waitlist for Room ${room.roomNumber}`, "info");
      setMyWaitlistRoomIds((prev) => {
        const next = new Set(prev);
        next.delete(room.id);
        return next;
      });
    } catch (err) {
      showToast(err.message || "Failed to leave waitlist", "error");
    }
  };

  const activeFilterCount = [
    search !== "",
    minCapacity !== "",
    sortBy !== "roomNumber",
    availabilityFilter !== "ALL",
    amenityFilter.length > 0
  ].filter(Boolean).length;

  let filteredRooms = [...rooms];
  if (search) filteredRooms = filteredRooms.filter((r) => r.roomNumber.toLowerCase().includes(search.toLowerCase()));
  if (minCapacity) filteredRooms = filteredRooms.filter((r) => r.capacity >= Number(minCapacity));
  if (availabilityFilter === "AVAILABLE") filteredRooms = filteredRooms.filter((r) => !isRoomBusy(r.id) && !r.underMaintenance);
  if (availabilityFilter === "BUSY") filteredRooms = filteredRooms.filter((r) => isRoomBusy(r.id));
  if (availabilityFilter === "MAINTENANCE") filteredRooms = filteredRooms.filter((r) => r.underMaintenance);
  if (amenityFilter.length > 0) {
    filteredRooms = filteredRooms.filter((r) => amenityFilter.every((a) => r.amenities?.includes(a)));
  }
  filteredRooms.sort((a, b) =>
    sortBy === "capacity" ? b.capacity - a.capacity : a.roomNumber.localeCompare(b.roomNumber)
  );

  const maintenanceCount = rooms.filter((r) => r.underMaintenance).length;
  const availableCount = rooms.filter((r) => !isRoomBusy(r.id) && !r.underMaintenance).length;
  const busyCount = rooms.filter((r) => isRoomBusy(r.id)).length;

  return (
    <div className="space-y-6">

      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Rooms</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
          Live availability across all campus rooms
        </p>
      </div>

      {user?.role === "ADMIN" && (
        <div className="card p-6 max-w-xl">
          <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-4">
            {editingId ? "✏️ Edit Room" : "➕ Add New Room"}
          </h2>
          <form onSubmit={handleSubmit} className="space-y-3">
            <input
              type="text" name="roomNumber"
              placeholder="Room Number (e.g. A101)"
              value={formData.roomNumber} onChange={handleChange}
              required className="input"
            />
            <input
              type="number" name="capacity"
              placeholder="Capacity (e.g. 30)"
              value={formData.capacity} onChange={handleChange}
              required className="input"
            />

            <div>
              <label className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2 block">Amenities</label>
              <div className="flex flex-wrap gap-2">
                {ALL_AMENITIES.map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => toggleAmenity(a)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition flex items-center gap-1.5 ${
                      formData.amenities.includes(a)
                        ? "bg-brand-600 text-white border-brand-600"
                        : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700"
                    }`}
                  >
                    {AMENITY_ICONS[a]} {AMENITY_LABELS[a]}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button type="submit" className="btn-primary">
                {editingId ? "Update Room" : "Create Room"}
              </button>
              {editingId && (
                <button type="button" onClick={cancelEdit} className="btn-secondary">Cancel</button>
              )}
            </div>
          </form>
        </div>
      )}

      {!loading && (
        <div className="flex gap-3 flex-wrap">
          {[
            { label: "Total", value: rooms.length, color: "text-slate-700 dark:text-slate-200" },
            { label: "Available", value: availableCount, color: "text-emerald-600 dark:text-emerald-400" },
            { label: "Busy", value: busyCount, color: "text-red-500 dark:text-red-400" },
            { label: "Maintenance", value: maintenanceCount, color: "text-amber-600 dark:text-amber-400" },
          ].map((s) => (
            <div key={s.label} className="card px-5 py-3 flex items-center gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{s.label}</span>
              <span className={`text-lg font-bold ${s.color}`}>{s.value}</span>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center gap-3">
        <button onClick={() => setFiltersOpen(!filtersOpen)} className="btn-secondary flex items-center gap-2">
          <span>🔽 Filters</span>
          {activeFilterCount > 0 && (
            <span className="bg-brand-600 text-white text-xs px-2 py-0.5 rounded-full font-bold">
              {activeFilterCount}
            </span>
          )}
        </button>
        {activeFilterCount > 0 && (
          <button onClick={resetFilters} className="text-sm text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 underline">
            Reset all
          </button>
        )}
      </div>

      {filtersOpen && (
        <div className="card p-5 space-y-4 animate-fade-in">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: "Search Room",
                content: <input type="text" placeholder="e.g. A101" value={search}
                  onChange={(e) => setSearch(e.target.value)} className="input" />
              },
              {
                label: "Min Capacity",
                content: <input type="number" placeholder="e.g. 30" value={minCapacity}
                  onChange={(e) => setMinCapacity(e.target.value)} className="input" />
              },
              {
                label: "Sort By",
                content: (
                  <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="input">
                    <option value="roomNumber">Room Number</option>
                    <option value="capacity">Capacity (High to Low)</option>
                  </select>
                )
              },
              {
                label: "Availability",
                content: (
                  <select value={availabilityFilter} onChange={(e) => setAvailabilityFilter(e.target.value)} className="input">
                    <option value="ALL">All Rooms</option>
                    <option value="AVAILABLE">Available Only</option>
                    <option value="BUSY">Busy Only</option>
                    <option value="MAINTENANCE">Under Maintenance</option>
                  </select>
                )
              },
            ].map(({ label, content }) => (
              <div key={label}>
                <label className="text-xs font-semibold uppercase tracking-wide mb-1.5 block
                  text-slate-500 dark:text-slate-400">
                  {label}
                </label>
                {content}
              </div>
            ))}
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wide mb-2 block text-slate-500 dark:text-slate-400">
              Amenities
            </label>
            <div className="flex flex-wrap gap-2">
              {ALL_AMENITIES.map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => toggleAmenityFilter(a)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition flex items-center gap-1.5 ${
                    amenityFilter.includes(a)
                      ? "bg-brand-600 text-white border-brand-600"
                      : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700"
                  }`}
                >
                  {AMENITY_ICONS[a]} {AMENITY_LABELS[a]}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {!loading && (
        <p className="text-sm text-slate-400 dark:text-slate-500">
          Showing{" "}
          <span className="font-semibold text-slate-600 dark:text-slate-300">{filteredRooms.length}</span>
          {" "}of{" "}
          <span className="font-semibold text-slate-600 dark:text-slate-300">{rooms.length}</span>
          {" "}rooms
        </p>
      )}

      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="card p-5 space-y-3">
              <div className="skeleton h-5 w-24 rounded" />
              <div className="skeleton h-4 w-16 rounded" />
              <div className="skeleton h-8 w-full rounded mt-4" />
            </div>
          ))}
        </div>
      )}

      {!loading && filteredRooms.length === 0 && (
        <div className="card py-16 text-center">
          <p className="text-5xl mb-4">{rooms.length === 0 ? "🏫" : "🔍"}</p>
          <p className="font-semibold text-slate-700 dark:text-slate-200 mb-1">
            {rooms.length === 0 ? "No rooms yet" : "No rooms match your filters"}
          </p>
          <p className="text-sm text-slate-400 dark:text-slate-500 mb-4">
            {rooms.length === 0
              ? "Add your first room using the form above"
              : "Try adjusting your search or filters"}
          </p>
          {rooms.length > 0 && (
            <button onClick={resetFilters} className="btn-secondary mx-auto">Reset Filters</button>
          )}
        </div>
      )}

      {!loading && filteredRooms.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredRooms.map((room) => {
            const busy = isRoomBusy(room.id);
            const busyUntil = getBusyUntil(room.id);
            const maintenance = room.underMaintenance;
            const isToggling = maintenanceLoading === room.id;
            const onWaitlist = myWaitlistRoomIds.has(room.id);

            const topBg = maintenance
              ? "bg-amber-50 dark:bg-amber-500/10"
              : busy
                ? "bg-red-50 dark:bg-red-500/10"
                : "bg-emerald-50 dark:bg-emerald-500/10";

            const statusBadge = maintenance ? (
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full border
                bg-amber-100 dark:bg-amber-500/20
                text-amber-700 dark:text-amber-400
                border-amber-200 dark:border-amber-500/30">
                🔧 Maintenance
              </span>
            ) : busy ? (
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full border
                bg-red-100 dark:bg-red-500/20
                text-red-600 dark:text-red-400
                border-red-200 dark:border-red-500/30">
                🔴 Busy until {new Date(busyUntil).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </span>
            ) : (
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full border
                bg-emerald-100 dark:bg-emerald-500/20
                text-emerald-600 dark:text-emerald-400
                border-emerald-200 dark:border-emerald-500/30">
                🟢 Available
              </span>
            );

            return (
              <div
                key={room.id}
                className="card hover:shadow-elevated hover:scale-[1.015] transition-all duration-200 overflow-hidden"
              >

                <div className={`px-5 py-4 ${topBg}`}>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h3 className="text-base font-bold text-slate-800 dark:text-white">
                      {room.roomNumber}
                    </h3>
                    {statusBadge}
                  </div>
                </div>

                <div className="px-5 py-4">
                  <div className="flex items-center gap-2 text-sm mb-3 text-slate-600 dark:text-slate-300">
                    <span>👥</span>
                    <span>Capacity: <strong className="text-slate-800 dark:text-white">{room.capacity}</strong></span>
                  </div>

                  {room.amenities && room.amenities.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {room.amenities.map((a) => (
                        <span key={a} title={AMENITY_LABELS[a]} className="text-xs px-2 py-0.5 rounded-full
                          bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {AMENITY_ICONS[a]} {AMENITY_LABELS[a]}
                        </span>
                      ))}
                    </div>
                  )}

                  {!maintenance && (
                    <button
                      onClick={() => setBookingRoom(room)}
                      className="btn-primary w-full mb-3"
                    >
                      📅 Book This Room
                    </button>
                  )}

                  {(busy || maintenance) && (
                    onWaitlist ? (
                      <button
                        onClick={() => leaveWaitlist(room)}
                        className="w-full text-xs px-3 py-1.5 rounded-lg border transition font-medium mb-3
                          border-emerald-200 dark:border-emerald-500/30
                          text-emerald-600 dark:text-emerald-400
                          hover:bg-emerald-50 dark:hover:bg-emerald-500/10
                          flex items-center justify-center gap-1.5"
                      >
                        ✓ On Waitlist — Leave
                      </button>
                    ) : (
                      <button
                        onClick={() => joinWaitlist(room)}
                        className="w-full text-xs px-3 py-1.5 rounded-lg border transition font-medium mb-3
                          border-brand-200 dark:border-brand-500/30
                          text-brand-600 dark:text-brand-400
                          hover:bg-brand-50 dark:hover:bg-brand-600/10
                          flex items-center justify-center gap-1.5"
                      >
                        🔔 Join Waitlist
                      </button>
                    )
                  )}

                  {user?.role === "ADMIN" && (
                    <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleEdit(room)}
                          className="flex-1 text-xs px-3 py-1.5 rounded-lg border transition font-medium
                            border-brand-200 dark:border-brand-500/30
                            text-brand-600 dark:text-brand-400
                            hover:bg-brand-50 dark:hover:bg-brand-600/10"
                        >
                          ✏️ Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingRoom(room)}
                          className="flex-1 text-xs px-3 py-1.5 rounded-lg border transition font-medium
                            border-red-200 dark:border-red-500/30
                            text-red-500 dark:text-red-400
                            hover:bg-red-50 dark:hover:bg-red-500/10"
                        >
                          🗑️ Delete
                        </button>
                      </div>

                      <button
                        onClick={() => handleMaintenance(room)}
                        disabled={isToggling}
                        className={`w-full text-xs px-3 py-1.5 rounded-lg border transition font-medium
                          disabled:opacity-50 disabled:cursor-not-allowed
                          flex items-center justify-center gap-1.5 ${maintenance
                            ? "border-emerald-200 dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10"
                            : "border-amber-200 dark:border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-500/10"
                          }`}
                      >
                        {isToggling ? (
                          <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                        ) : maintenance ? (
                          "✅ Mark Available"
                        ) : (
                          "🔧 Block for Maintenance"
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {bookingRoom && (
        <BookRoomModal
          room={bookingRoom}
          onClose={() => setBookingRoom(null)}
          onSuccess={loadAll}
        />
      )}

      {/* ✅ NEW (#1): delete confirmation modal, replacing window.confirm */}
      {deletingRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800
            rounded-2xl shadow-2xl p-6 w-full max-w-sm animate-fade-in text-center">
            <div className="w-12 h-12 mx-auto mb-4 rounded-full flex items-center justify-center
              bg-red-50 dark:bg-red-500/10 text-2xl">
              🗑️
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
              Remove Room {deletingRoom.roomNumber}?
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
              Are you sure you want to remove this room? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeletingRoom(null)}
                disabled={deleteLoading}
                className="btn-secondary flex-1 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={deleteLoading}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 rounded-lg text-sm font-medium transition disabled:opacity-50"
              >
                {deleteLoading ? "Removing..." : "Yes, remove"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Rooms;