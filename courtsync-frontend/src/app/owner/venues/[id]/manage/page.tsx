'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Save,
  Upload,
  Plus,
  Trash2,
  Edit3,
  Calendar,
  Loader2,
  Image as ImageIcon,
  FileSpreadsheet,
  Wrench,
  X,
} from 'lucide-react';
import api from '@/lib/api';
import type { ApiResponse, Venue, Court } from '@/types';

export default function VenueManagePage() {
  const params = useParams();
  const venueId = params.id as string;
  const queryClient = useQueryClient();

  // Venue state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [zipCode, setZipCode] = useState('');
  const [basePrice, setBasePrice] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [openTime, setOpenTime] = useState('');
  const [closeTime, setCloseTime] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Court editing
  const [editingCourt, setEditingCourt] = useState<Court | null>(null);
  const [newCourtName, setNewCourtName] = useState('');
  const [newCourtType, setNewCourtType] = useState<'singles' | 'doubles' | 'multi'>('doubles');
  const [newCourtSurface, setNewCourtSurface] = useState<'wooden' | 'synthetic' | 'cement' | 'mat'>('synthetic');
  const [showAddCourt, setShowAddCourt] = useState(false);

  // CSV upload
  const [csvFile, setCsvFile] = useState<File | null>(null);

  const { data: venue, isLoading: venueLoading } = useQuery({
    queryKey: ['venue', venueId],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Venue>>(`/venues/${venueId}`);
      return res.data.data.venue;
    },
  });

  const { data: courts, isLoading: courtsLoading } = useQuery({
    queryKey: ['courts', venueId],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Court[]>>(`/venues/${venueId}/courts`);
      return res.data.data;
    },
  });

  useEffect(() => {
    if (venue) {
      setName(venue.name);
      setDescription(venue.description);
      setStreet(venue.address.street);
      setCity(venue.address.city);
      setState(venue.address.state);
      setZipCode(venue.address.zipCode);
      setBasePrice(venue.basePrice.toString());
      setPhone(venue.phone);
      setEmail(venue.email);
      setOpenTime(venue.operatingHours.open);
      setCloseTime(venue.operatingHours.close);
    }
  }, [venue]);

  const updateVenue = useMutation({
    mutationFn: async () => {
      const res = await api.put(`/venues/${venueId}`, {
        name,
        description,
        address: { street, city, state, zipCode },
        basePrice: parseFloat(basePrice),
        phone,
        email,
        operatingHours: { open: openTime, close: closeTime },
      });
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['venue', venueId] });
      setSuccessMsg('Venue updated successfully');
      setTimeout(() => setSuccessMsg(''), 3000);
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.message || 'Failed to update venue');
      setTimeout(() => setErrorMsg(''), 5000);
    },
  });

  const uploadPhoto = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('photos', file);
      const res = await api.post(`/venues/${venueId}/photos`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['venue', venueId] });
      setSuccessMsg('Photo uploaded');
      setTimeout(() => setSuccessMsg(''), 3000);
    },
    onError: () => {
      setErrorMsg('Failed to upload photo');
      setTimeout(() => setErrorMsg(''), 5000);
    },
  });

  const uploadCsv = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('csv', file);
      const res = await api.post(`/venues/${venueId}/courts/bulk`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courts', venueId] });
      setCsvFile(null);
      setSuccessMsg('Courts imported from CSV');
      setTimeout(() => setSuccessMsg(''), 3000);
    },
    onError: () => {
      setErrorMsg('CSV import failed. This feature is currently unavailable.');
      setTimeout(() => setErrorMsg(''), 5000);
    },
  });

  const addCourt = useMutation({
    mutationFn: async () => {
      const res = await api.post(`/venues/${venueId}/courts`, {
        name: newCourtName,
        type: newCourtType,
        surface: newCourtSurface,
      });
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courts', venueId] });
      setNewCourtName('');
      setShowAddCourt(false);
      setSuccessMsg('Court added');
      setTimeout(() => setSuccessMsg(''), 3000);
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.message || 'Failed to add court');
      setTimeout(() => setErrorMsg(''), 5000);
    },
  });

  const deleteCourt = useMutation({
    mutationFn: async (courtId: string) => {
      await api.delete(`/venues/${venueId}/courts/${courtId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courts', venueId] });
    },
  });

  const generateSlots = useMutation({
    mutationFn: async () => {
      const res = await api.post(`/venues/${venueId}/slots/generate`);
      return res.data;
    },
    onSuccess: () => {
      setSuccessMsg('Slots generated successfully');
      setTimeout(() => setSuccessMsg(''), 3000);
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.message || 'Failed to generate slots');
      setTimeout(() => setErrorMsg(''), 5000);
    },
  });

  if (venueLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-48 bg-bg-tertiary rounded" />
          <div className="glass-card p-8 space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-10 bg-bg-tertiary rounded" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Manage Venue</h1>
          <p className="text-text-secondary text-sm mt-1">{venue?.name}</p>
        </div>
        <button
          onClick={() => generateSlots.mutate()}
          disabled={generateSlots.isPending}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-accent hover:bg-accent-hover text-white font-medium rounded-xl transition-all text-sm disabled:opacity-50"
        >
          {generateSlots.isPending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Calendar className="w-4 h-4" />
          )}
          Generate Slots
        </button>
      </div>

      {successMsg && (
        <div className="mb-6 p-3 rounded-lg bg-emerald-400/10 border border-emerald-400/20 text-emerald-400 text-sm">
          {successMsg}
        </div>
      )}
      {errorMsg && (
        <div className="mb-6 p-3 rounded-lg bg-red-400/10 border border-red-400/20 text-red-400 text-sm">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Venue Details */}
        <div className="lg:col-span-2 space-y-8">
          <div className="glass-card p-6">
            <h2 className="text-lg font-semibold mb-6">Venue Details</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1.5">Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1.5">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors resize-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1.5">Street</label>
                  <input
                    type="text"
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    className="w-full px-4 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1.5">City</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-4 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1.5">State</label>
                  <input
                    type="text"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="w-full px-4 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1.5">ZIP Code</label>
                  <input
                    type="text"
                    value={zipCode}
                    onChange={(e) => setZipCode(e.target.value)}
                    className="w-full px-4 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1.5">Base Price (₹)</label>
                  <input
                    type="number"
                    value={basePrice}
                    onChange={(e) => setBasePrice(e.target.value)}
                    className="w-full px-4 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1.5">Open</label>
                  <input
                    type="time"
                    value={openTime}
                    onChange={(e) => setOpenTime(e.target.value)}
                    className="w-full px-4 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1.5">Close</label>
                  <input
                    type="time"
                    value={closeTime}
                    onChange={(e) => setCloseTime(e.target.value)}
                    className="w-full px-4 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1.5">Phone</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-4 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1.5">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
                  />
                </div>
              </div>

              <div className="p-3 rounded-lg bg-yellow-400/5 border border-yellow-400/20">
                <div className="flex items-center gap-2 text-yellow-400 text-sm">
                  <Wrench className="w-4 h-4" />
                  <span>Maintenance mode toggle unavailable</span>
                </div>
              </div>

              <button
                onClick={() => updateVenue.mutate()}
                disabled={updateVenue.isPending}
                className="w-full py-2.5 bg-accent hover:bg-accent-hover text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {updateVenue.isPending ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <Save className="w-4 h-4" /> Save Changes
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Photos */}
          <div className="glass-card p-6">
            <h2 className="text-lg font-semibold mb-4">Photos</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-4">
              {venue?.photos && venue.photos.length > 0 ? (
                venue.photos.map((photo, i) => (
                  <div key={i} className="aspect-video rounded-lg bg-bg-tertiary overflow-hidden border border-border">
                    <img src={photo} alt={`Venue photo ${i + 1}`} className="w-full h-full object-cover" />
                  </div>
                ))
              ) : (
                <div className="col-span-full text-center py-8">
                  <ImageIcon className="w-10 h-10 text-text-muted mx-auto mb-2" />
                  <p className="text-text-muted text-sm">No photos uploaded</p>
                </div>
              )}
            </div>
            <label className="inline-flex items-center gap-2 px-4 py-2.5 bg-bg-tertiary border border-border rounded-lg text-sm text-text-secondary hover:border-accent hover:text-accent transition-colors cursor-pointer">
              <Upload className="w-4 h-4" />
              Upload Photo
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) uploadPhoto.mutate(file);
                }}
              />
            </label>
          </div>
        </div>

        {/* Sidebar: Courts & CSV */}
        <div className="space-y-8">
          {/* Courts */}
          <div className="glass-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Courts</h2>
              <button
                onClick={() => setShowAddCourt(!showAddCourt)}
                className="p-2 rounded-lg bg-accent-muted text-accent hover:bg-accent/20 transition-colors"
              >
                {showAddCourt ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              </button>
            </div>

            {showAddCourt && (
              <div className="mb-4 p-4 rounded-lg bg-bg-tertiary border border-border space-y-3 animate-slide-up">
                <input
                  type="text"
                  value={newCourtName}
                  onChange={(e) => setNewCourtName(e.target.value)}
                  className="w-full px-3 py-2 bg-bg-secondary border border-border rounded-lg text-text-primary text-sm focus:border-accent outline-none"
                  placeholder="Court name"
                />
                <select
                  value={newCourtType}
                  onChange={(e) => setNewCourtType(e.target.value as 'singles' | 'doubles' | 'multi')}
                  className="w-full px-3 py-2 bg-bg-secondary border border-border rounded-lg text-text-primary text-sm focus:border-accent outline-none"
                >
                  <option value="singles">Singles</option>
                  <option value="doubles">Doubles</option>
                  <option value="multi">Multi</option>
                </select>
                <select
                  value={newCourtSurface}
                  onChange={(e) => setNewCourtSurface(e.target.value as 'wooden' | 'synthetic' | 'cement' | 'mat')}
                  className="w-full px-3 py-2 bg-bg-secondary border border-border rounded-lg text-text-primary text-sm focus:border-accent outline-none"
                >
                  <option value="wooden">Wooden</option>
                  <option value="synthetic">Synthetic</option>
                  <option value="cement">Cement</option>
                  <option value="mat">Mat</option>
                </select>
                <button
                  onClick={() => addCourt.mutate()}
                  disabled={addCourt.isPending || !newCourtName}
                  className="w-full py-2 bg-accent hover:bg-accent-hover text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {addCourt.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                  Add Court
                </button>
              </div>
            )}

            {courtsLoading ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="animate-pulse h-16 bg-bg-tertiary rounded-lg" />
                ))}
              </div>
            ) : courts && courts.length > 0 ? (
              <div className="space-y-2">
                {courts.map((court) => (
                  <div
                    key={court._id}
                    className="flex items-center justify-between p-3 rounded-lg bg-bg-tertiary border border-border"
                  >
                    <div>
                      <p className="text-sm font-medium text-text-primary">{court.name}</p>
                      <p className="text-xs text-text-muted capitalize">
                        {court.type} &middot; {court.surface}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setEditingCourt(court)}
                        className="p-1.5 rounded text-text-muted hover:text-accent transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm('Delete this court?')) deleteCourt.mutate(court._id);
                        }}
                        className="p-1.5 rounded text-text-muted hover:text-red-400 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-text-muted text-sm text-center py-4">No courts added</p>
            )}
          </div>

          {/* CSV Bulk Upload */}
          <div className="glass-card p-6">
            <h2 className="text-lg font-semibold mb-4">Bulk Import Courts</h2>
            <p className="text-xs text-text-muted mb-4">Upload a CSV file to add multiple courts at once.</p>
            <label className="block w-full p-6 rounded-lg border-2 border-dashed border-border hover:border-accent transition-colors cursor-pointer text-center mb-3">
              <FileSpreadsheet className="w-8 h-8 text-text-muted mx-auto mb-2" />
              <p className="text-sm text-text-secondary">
                {csvFile ? csvFile.name : 'Choose CSV file'}
              </p>
              <input
                type="file"
                accept=".csv"
                className="hidden"
                onChange={(e) => setCsvFile(e.target.files?.[0] || null)}
              />
            </label>
            <button
              onClick={() => csvFile && uploadCsv.mutate(csvFile)}
              disabled={!csvFile || uploadCsv.isPending}
              className="w-full py-2 bg-bg-tertiary border border-border text-sm text-text-secondary rounded-lg hover:border-accent hover:text-accent transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {uploadCsv.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
              Import CSV
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
