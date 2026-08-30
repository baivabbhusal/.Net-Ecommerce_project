'use client';

import React, { useState, useRef } from 'react';
import { Upload, X, CheckCircle, Image as ImageIcon, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ImageUpload({
  value,
  onChange,
  label = 'Product Image',
  multiple = true,
}) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  const selectedItems = Array.isArray(value) ? value : value ? [value] : [];

  const getPreviewUrl = (item) => {
    if (!item) return '';
    if (typeof item === 'string') return item;
    if (item instanceof File) return URL.createObjectURL(item);
    return '';
  };

  const compressImage = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxWidth = 1400;
          const maxHeight = 1400;
          const ratio = Math.min(maxWidth / img.width, maxHeight / img.height, 1);
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * ratio));
          canvas.height = Math.max(1, Math.round(img.height * ratio));

          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Canvas unavailable'));
            return;
          }

          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          const quality = file.size > 2 * 1024 * 1024 ? 0.68 : 0.82;
          canvas.toBlob(
            (blob) => {
              if (!blob) {
                reject(new Error('Could not process image'));
                return;
              }

              const compressedFile = new File(
                [blob],
                file.name.replace(/\.[^/.]+$/, '') + '.jpg',
                { type: 'image/jpeg', lastModified: Date.now() }
              );

              resolve(compressedFile);
            },
            'image/jpeg',
            quality
          );
        };
        img.onerror = () => reject(new Error('Image processing failed'));
        img.src = reader.result;
      };
      reader.onerror = () => reject(new Error('Unable to read image'));
      reader.readAsDataURL(file);
    });

  const handleFiles = async (files) => {
    const incoming = Array.from(files || []);
    if (!incoming.length) return;

    const validFiles = incoming.filter((file) => file && file.type && file.type.startsWith('image/'));
    if (!validFiles.length) {
      toast.error('Please upload a valid image file (PNG, JPG, WEBP)');
      return;
    }

    const totalBytes = validFiles.reduce((sum, file) => sum + file.size, 0);
    if (totalBytes > 15 * 1024 * 1024) {
      toast.error('Total image size must be less than 15MB');
      return;
    }

    try {
      setIsUploading(true);
      setUploadProgress(10);

      const preparedFiles = [];
      for (let i = 0; i < validFiles.length; i++) {
        const file = validFiles[i];
        preparedFiles.push(file.size > 1 * 1024 * 1024 ? await compressImage(file) : file);
      }

      const nextItems = multiple ? [...selectedItems, ...preparedFiles] : preparedFiles.slice(0, 1);
      onChange(nextItems);
      toast.success(multiple ? 'Images selected successfully' : 'Image selected successfully');
    } catch (err) {
      toast.error(err?.message || 'Failed to process image');
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
    else if (e.type === 'dragleave') setDragActive(false);
  };

  const handleRemove = (itemToRemove) => {
    const nextItems = selectedItems.filter((item) => item !== itemToRemove);
    onChange(nextItems.length ? nextItems : '');
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
        {label}
      </label>

      {/* Hidden file input always present so "Add another image" can trigger it */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple={multiple}
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length) {
            handleFiles(e.target.files);
          }
        }}
      />

      {selectedItems.length > 0 ? (
        <div className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {selectedItems.map((item, index) => {
              const preview = getPreviewUrl(item);
              return (
                <div
                  key={preview || `${index}-${String(item)}`}
                  className="group relative overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-800"
                >
                  <img src={preview} alt="Uploaded preview" className="h-24 w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => handleRemove(item)}
                    className="absolute right-2 top-2 rounded-full bg-black/60 p-1 text-white opacity-0 transition group-hover:opacity-100"
                    aria-label="Remove image"
                    title="Remove image"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          <div
            onClick={() => fileInputRef.current?.click()}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-emerald-300 bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            {multiple ? 'Add another image' : 'Choose another image'}
          </div>
        </div>
      ) : (
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`cursor-pointer rounded-xl border-2 border-dashed p-6 text-center transition flex flex-col items-center justify-center ${
            dragActive
              ? 'border-emerald-500 bg-emerald-50/50 dark:border-emerald-400 dark:bg-emerald-950/20'
              : 'border-zinc-300 bg-zinc-50/50 hover:border-emerald-400 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/50 dark:hover:border-zinc-700'
          }`}
        >
          {isUploading ? (
            <div className="w-full max-w-xs space-y-2">
              <div className="flex items-center justify-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Preparing image{multiple ? 's' : ''}...</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                <div
                  className="h-full bg-emerald-600 transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          ) : (
            <>
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                <Upload className="h-5 w-5" />
              </div>
              <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                Click to upload or drag and drop
              </p>
              <p className="mt-0.5 text-[11px] text-zinc-400">
                {multiple ? 'Select multiple product images' : 'Select a product image'}
              </p>
            </>
          )}
        </div>
      )}

      {selectedItems.length > 0 && (
        <p className="flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400">
          <CheckCircle className="h-3.5 w-3.5" />
          {selectedItems.length} image{selectedItems.length > 1 ? 's' : ''} ready
        </p>
      )}
    </div>
  );
}
