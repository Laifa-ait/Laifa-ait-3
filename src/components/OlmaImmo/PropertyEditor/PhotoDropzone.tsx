import React, { useRef } from 'react';
import { Upload, Camera, Loader2 } from 'lucide-react';

interface PhotoDropzoneProps {
  isProcessing: boolean;
  isDragging: boolean;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent) => void;
  onFilesSelected: (files: FileList | null) => void;
}

export const PhotoDropzone: React.FC<PhotoDropzoneProps> = ({
  isProcessing,
  isDragging,
  onDragOver,
  onDragLeave,
  onDrop,
  onFilesSelected,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  return (
    <div
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={`relative rounded-[22px] p-7 sm:p-9 border-2 border-dashed transition-colors duration-200 text-center flex flex-col items-center justify-center gap-4 ${
        isDragging
          ? 'border-[#1565F6] bg-[#E7F0FD]/70'
          : 'border-[#C7DCF9] hover:border-[#1565F6] bg-[#F7F9FC] hover:bg-[#EDF2FA]/60'
      }`}
    >
      <div className="w-14 h-14 rounded-2xl bg-white shadow-xs border border-[#DDE6F4] flex items-center justify-center text-[#1565F6]">
        {isProcessing ? (
          <Loader2 className="w-7 h-7 animate-spin text-[#1565F6]" />
        ) : (
          <Upload className="w-7 h-7 text-[#1565F6]" />
        )}
      </div>

      <div className="space-y-1 max-w-md">
        <h4 className="text-sm font-bold text-[#0B1A33]">
          {isProcessing ? 'Optimisation des photos...' : 'Glissez-déposez vos photos ici'}
        </h4>
        <p className="text-xs text-[#52637A]">
          Sélectionnez plusieurs photos à la fois depuis votre téléphone ou ordinateur.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <button
          type="button"
          disabled={isProcessing}
          onClick={() => fileInputRef.current?.click()}
          className="px-5 py-2.5 olma-soft-navy-cta text-white text-xs font-bold rounded-full transition-colors cursor-pointer flex items-center gap-2 disabled:opacity-50"
        >
          <Upload className="w-4 h-4 text-white" />
          <span>Sélectionner des photos</span>
        </button>

        <button
          type="button"
          disabled={isProcessing}
          onClick={() => cameraInputRef.current?.click()}
          className="px-5 py-2.5 bg-white hover:bg-[#EDF2FA] text-[#0B1A33] border border-[#DDE6F4] text-xs font-bold rounded-full shadow-xs transition-colors cursor-pointer flex items-center gap-2 disabled:opacity-50"
        >
          <Camera className="w-4 h-4 text-[#1565F6]" />
          <span>Prendre une photo</span>
        </button>
      </div>

      <span className="text-[11px] text-[#7889A0]">
        Formats acceptés : JPG, PNG, WebP, HEIC • Compression HD automatique
      </span>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*"
        onChange={(e) => {
          onFilesSelected(e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={(e) => {
          onFilesSelected(e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />
    </div>
  );
};
