import { useState, useRef, useEffect } from 'react';

export default function ImageCropperModal({ isOpen, onClose, onCropComplete, imageUrl }) {
    const [crop, setCrop] = useState({ x: 0, y: 0, width: 200, height: 200 });
    const [scale, setScale] = useState(1);
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
    const canvasRef = useRef(null);
    const imageRef = useRef(null);
    const [imageLoaded, setImageLoaded] = useState(false);
    const [imageDimensions, setImageDimensions] = useState({ width: 0, height: 0 });

    useEffect(() => {
        if (imageUrl && isOpen) {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
                imageRef.current = img;
                setImageDimensions({ width: img.width, height: img.height });

                // Center crop initially
                const size = Math.min(img.width, img.height, 400);
                setCrop({
                    x: (img.width - size) / 2,
                    y: (img.height - size) / 2,
                    width: size,
                    height: size
                });
                setImageLoaded(true);
                drawCanvas();
            };
            img.src = imageUrl;
        }
    }, [imageUrl, isOpen]);

    useEffect(() => {
        if (imageLoaded) {
            drawCanvas();
        }
    }, [crop, scale, imageLoaded]);

    const drawCanvas = () => {
        const canvas = canvasRef.current;
        if (!canvas || !imageRef.current) return;

        const ctx = canvas.getContext('2d');
        const img = imageRef.current;

        // Set canvas size
        canvas.width = 500;
        canvas.height = 500;

        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Calculate scaled dimensions
        const scaledWidth = img.width * scale;
        const scaledHeight = img.height * scale;

        // Center the image
        const offsetX = (canvas.width - scaledWidth) / 2;
        const offsetY = (canvas.height - scaledHeight) / 2;

        // Draw image
        ctx.drawImage(img, offsetX, offsetY, scaledWidth, scaledHeight);

        // Draw crop overlay (darken outside crop area)
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';

        // Top
        ctx.fillRect(0, 0, canvas.width, offsetY + crop.y * scale);
        // Bottom
        ctx.fillRect(0, offsetY + (crop.y + crop.height) * scale, canvas.width, canvas.height);
        // Left
        ctx.fillRect(0, offsetY + crop.y * scale, offsetX + crop.x * scale, crop.height * scale);
        // Right
        ctx.fillRect(offsetX + (crop.x + crop.width) * scale, offsetY + crop.y * scale, canvas.width, crop.height * scale);

        // Draw crop rectangle
        ctx.strokeStyle = '#6366f1';
        ctx.lineWidth = 3;
        ctx.strokeRect(
            offsetX + crop.x * scale,
            offsetY + crop.y * scale,
            crop.width * scale,
            crop.height * scale
        );

        // Draw corner handles
        const handleSize = 12;
        ctx.fillStyle = '#6366f1';
        const corners = [
            { x: offsetX + crop.x * scale, y: offsetY + crop.y * scale },
            { x: offsetX + (crop.x + crop.width) * scale, y: offsetY + crop.y * scale },
            { x: offsetX + crop.x * scale, y: offsetY + (crop.y + crop.height) * scale },
            { x: offsetX + (crop.x + crop.width) * scale, y: offsetY + (crop.y + crop.height) * scale }
        ];
        corners.forEach(corner => {
            ctx.fillRect(corner.x - handleSize / 2, corner.y - handleSize / 2, handleSize, handleSize);
        });
    };

    const handleMouseDown = (e) => {
        const canvas = canvasRef.current;
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        setIsDragging(true);
        setDragStart({ x, y });
    };

    const handleMouseMove = (e) => {
        if (!isDragging) return;

        const canvas = canvasRef.current;
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const dx = (x - dragStart.x) / scale;
        const dy = (y - dragStart.y) / scale;

        setCrop(prev => ({
            ...prev,
            x: Math.max(0, Math.min(prev.x + dx, imageDimensions.width - prev.width)),
            y: Math.max(0, Math.min(prev.y + dy, imageDimensions.height - prev.height))
        }));

        setDragStart({ x, y });
    };

    const handleMouseUp = () => {
        setIsDragging(false);
    };

    const handleCropSizeChange = (dimension, value) => {
        const numValue = parseInt(value) || 0;
        setCrop(prev => {
            const newCrop = { ...prev, [dimension]: numValue };
            // Ensure crop doesn't exceed image bounds
            if (dimension === 'width') {
                newCrop.width = Math.min(numValue, imageDimensions.width - prev.x);
            } else if (dimension === 'height') {
                newCrop.height = Math.min(numValue, imageDimensions.height - prev.y);
            }
            return newCrop;
        });
    };

    const getCroppedImage = () => {
        if (!imageRef.current) return null;

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        // Set output size (square for profile picture)
        const outputSize = 400;
        canvas.width = outputSize;
        canvas.height = outputSize;

        // Draw cropped and resized image
        ctx.drawImage(
            imageRef.current,
            crop.x,
            crop.y,
            crop.width,
            crop.height,
            0,
            0,
            outputSize,
            outputSize
        );

        return canvas.toDataURL('image/jpeg', 0.9);
    };

    const handleApplyCrop = () => {
        const croppedImage = getCroppedImage();
        if (croppedImage) {
            onCropComplete(croppedImage);
            onClose();
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-900 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                    <div className="flex items-center justify-between">
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Crop & Resize Photo</h2>
                        <button
                            onClick={onClose}
                            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
                        >
                            <span className="material-icons text-gray-500">close</span>
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="p-6">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Canvas */}
                        <div className="lg:col-span-2">
                            <div className="bg-gray-100 dark:bg-gray-800 rounded-xl p-4 flex items-center justify-center">
                                <canvas
                                    ref={canvasRef}
                                    className="max-w-full h-auto cursor-move border-2 border-gray-300 dark:border-gray-600 rounded-lg"
                                    onMouseDown={handleMouseDown}
                                    onMouseMove={handleMouseMove}
                                    onMouseUp={handleMouseUp}
                                    onMouseLeave={handleMouseUp}
                                />
                            </div>
                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 text-center">
                                Drag to reposition • Use controls to adjust size
                            </p>
                        </div>

                        {/* Controls */}
                        <div className="space-y-6">
                            {/* Scale */}
                            <div>
                                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">
                                    Zoom
                                </label>
                                <input
                                    type="range"
                                    min="0.1"
                                    max="3"
                                    step="0.05"
                                    value={scale}
                                    onChange={(e) => setScale(parseFloat(e.target.value))}
                                    className="w-full accent-primary"
                                />
                                <div className="flex justify-between text-xs text-gray-500 mt-1">
                                    <span>10%</span>
                                    <span className="font-bold text-primary">{Math.round(scale * 100)}%</span>
                                    <span>300%</span>
                                </div>
                            </div>

                            {/* Crop Size */}
                            <div>
                                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">
                                    Crop Size
                                </label>
                                <div className="space-y-3">
                                    <div>
                                        <label className="text-xs text-gray-500 dark:text-gray-400">Width (px)</label>
                                        <input
                                            type="number"
                                            value={Math.round(crop.width)}
                                            onChange={(e) => handleCropSizeChange('width', e.target.value)}
                                            className="w-full mt-1 px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-primary outline-none"
                                            min="50"
                                            max={imageDimensions.width}
                                        />
                                    </div>
                                    <div>
                                        <label className="text-xs text-gray-500 dark:text-gray-400">Height (px)</label>
                                        <input
                                            type="number"
                                            value={Math.round(crop.height)}
                                            onChange={(e) => handleCropSizeChange('height', e.target.value)}
                                            className="w-full mt-1 px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-primary outline-none"
                                            min="50"
                                            max={imageDimensions.height}
                                        />
                                    </div>
                                    <button
                                        onClick={() => {
                                            const size = Math.min(crop.width, crop.height);
                                            setCrop(prev => ({ ...prev, width: size, height: size }));
                                        }}
                                        className="w-full px-3 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 rounded-lg text-sm font-medium transition-colors"
                                    >
                                        Make Square
                                    </button>
                                </div>
                            </div>

                            {/* Quick Presets */}
                            <div>
                                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">
                                    Quick Sizes
                                </label>
                                <div className="grid grid-cols-2 gap-2">
                                    {[200, 300, 400, 500].map(size => (
                                        <button
                                            key={size}
                                            onClick={() => {
                                                const maxSize = Math.min(size, imageDimensions.width, imageDimensions.height);
                                                setCrop(prev => ({
                                                    ...prev,
                                                    width: maxSize,
                                                    height: maxSize,
                                                    x: Math.min(prev.x, imageDimensions.width - maxSize),
                                                    y: Math.min(prev.y, imageDimensions.height - maxSize)
                                                }));
                                            }}
                                            className="px-3 py-2 bg-gray-100 dark:bg-gray-800 hover:bg-primary hover:text-white rounded-lg text-sm font-medium transition-colors"
                                        >
                                            {size}×{size}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Output Info */}
                            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
                                <div className="flex items-start gap-2">
                                    <span className="material-icons text-blue-600 dark:text-blue-400 text-sm">info</span>
                                    <div className="text-xs text-blue-700 dark:text-blue-300">
                                        <p className="font-bold mb-1">Output: 400×400px</p>
                                        <p>Perfect for profile pictures. Your image will be resized to fit.</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        className="px-6 py-2.5 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-900 dark:text-white font-semibold rounded-lg transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleApplyCrop}
                        className="px-6 py-2.5 bg-primary hover:bg-primary-dark text-white font-semibold rounded-lg transition-colors flex items-center gap-2"
                    >
                        <span className="material-icons text-sm">check</span>
                        Apply & Save
                    </button>
                </div>
            </div>
        </div>
    );
}
