import React, { useState, useRef, MouseEvent } from 'react';
import styled from '@emotion/styled';
import { keyframes } from '@emotion/react';
import { ProductImage } from '@/src/components/atoms';
import { optimizeImage } from '@/src/util/optimizeImage';

interface MagnifierProps {
    src: string;
    zoomSrc?: string;
    alt?: string;
    width?: string | number;
    height?: string | number;
    zoomLevel?: number;
    size?: 'thumbnail' | 'tile' | 'popup' | 'detail' | 'full' | 'thumbnail-big';
}

export const Magnifier: React.FC<MagnifierProps> = ({ src, zoomSrc, alt = '', zoomLevel = 3, size = 'detail' }) => {
    const [showMagnifier, setShowMagnifier] = useState(false);
    const [magnifierPosition, setMagnifierPosition] = useState({ x: 0, y: 0 });
    const [zoomImagePosition, setZoomImagePosition] = useState({ x: 0, y: 0 });
    const imgRef = useRef<HTMLImageElement>(null);
    const zoomWindowRef = useRef<HTMLDivElement>(null);

    // Optimize image for zoom window, prefer the high-res zoomSrc when provided
    const zoomImageSrc = optimizeImage({ src: zoomSrc ?? src, size: 'full' });

    const handleMouseEnter = () => {
        setShowMagnifier(true);
    };

    const handleMouseLeave = () => {
        setShowMagnifier(false);
    };

    const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
        if (!imgRef.current) return;

        const { top, left, width, height } = imgRef.current.getBoundingClientRect();
        const x = e.pageX - left - window.scrollX;
        const y = e.pageY - top - window.scrollY;

        // Calculate magnifier lens position
        const magnifierSize = 180;
        let magnifierX = x - magnifierSize / 2;
        let magnifierY = y - magnifierSize / 2;

        // Clamp lens position
        if (magnifierX < 0) magnifierX = 0;
        if (magnifierY < 0) magnifierY = 0;
        if (magnifierX > width - magnifierSize) magnifierX = width - magnifierSize;
        if (magnifierY > height - magnifierSize) magnifierY = height - magnifierSize;

        setMagnifierPosition({ x: magnifierX, y: magnifierY });

        // Calculate zoom image position
        if (zoomWindowRef.current) {
            const zoomWindowWidth = zoomWindowRef.current.offsetWidth;
            const zoomWindowHeight = zoomWindowRef.current.offsetHeight;

            // Calculate the dimensions of the zoomed image
            // We assume the zoomed image is scaled by zoomLevel relative to the displayed image
            const zoomImgWidth = width * zoomLevel;
            const zoomImgHeight = height * zoomLevel;

            const xPercent = x / width;
            const yPercent = y / height;

            // Calculate position to keep the corresponding point in view
            // Formula: - (percent * (zoomImgDim - windowDim))
            // This maps 0% -> 0 and 100% -> max scroll
            const zoomX = -xPercent * (zoomImgWidth - zoomWindowWidth);
            const zoomY = -yPercent * (zoomImgHeight - zoomWindowHeight);

            setZoomImagePosition({ x: zoomX, y: zoomY });
        }
    };

    return (
        <Container onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave} onMouseMove={handleMouseMove}>
            <ProductImage ref={imgRef} src={src} alt={alt} size={size} />
            {showMagnifier && (
                <>
                    <Lens
                        style={{
                            top: `${magnifierPosition.y}px`,
                            left: `${magnifierPosition.x}px`,
                        }}
                    />
                    <ZoomWindow ref={zoomWindowRef}>
                        <ZoomImage
                            src={zoomImageSrc}
                            alt={alt}
                            style={{
                                width: imgRef.current ? imgRef.current.width * zoomLevel : 'auto',
                                height: imgRef.current ? imgRef.current.height * zoomLevel : 'auto',
                                transform: `translate(${zoomImagePosition.x}px, ${zoomImagePosition.y}px)`,
                            }}
                        />
                    </ZoomWindow>
                </>
            )}
        </Container>
    );
};

const Container = styled.div`
    position: relative;
    display: inline-block;
    cursor: crosshair;
`;

const Lens = styled.div`
    position: absolute;
    width: 180px;
    height: 180px;
    border: 1px solid #d4d4d4;
    background-color: rgba(255, 255, 255, 0.3);
    pointer-events: none;
`;

const fadeIn = keyframes`
    from {
        opacity: 0;
        transform: scale(0.95);
    }
    to {
        opacity: 1;
        transform: scale(1);
    }
`;

const ZoomWindow = styled.div`
    position: absolute;
    top: 0;
    left: 105%;
    width: 600px;
    height: 600px;
    border: 1px solid #d4d4d4;
    background-color: white;
    z-index: 1000;
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
    overflow: hidden;
    animation: ${fadeIn} 0.7s ease-in-out;
    pointer-events: none;

    @media (max-width: 1024px) {
        display: none;
    }
`;

const ZoomImage = styled.img`
    position: absolute;
    top: 0;
    left: 0;
    max-width: none; /* Allow image to exceed container */
    pointer-events: none;
`;
