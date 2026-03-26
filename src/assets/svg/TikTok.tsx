import React from 'react';

interface TikTokIconProps {
    size?: string;
    className?: string;
}

export const TikTok: React.FC<TikTokIconProps> = ({ size = '24', className }) => {
    const sizeValue = typeof size === 'string' && size.includes('rem') ? `${parseFloat(size) * 10}px` : size;

    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            width={sizeValue}
            height={sizeValue}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}>
            <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
        </svg>
    );
};
