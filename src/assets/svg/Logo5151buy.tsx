import React from 'react';

interface SvgProps {
    width?: number;
    height?: number;
}

export const Logo5151buy: React.FC<SvgProps> = ({ height, width }) => {
    const logoWidth = width || 104;
    const logoHeight = height || 89;

    return (
        <svg viewBox="0 0 104 89" fill="none" xmlns="http://www.w3.org/2000/svg" width={logoWidth} height={logoHeight}>
            {/* 5151BUY 文字 */}
            <text
                x="52"
                y="45"
                fontSize="30"
                fontWeight="700"
                fill="#333"
                textAnchor="middle"
                dominantBaseline="middle"
                fontFamily="Arial, sans-serif"
                letterSpacing="0">
                5151BUY
            </text>
            {/* 装饰元素 - 保持原有的装饰样式 */}
            <path d="M43 78V88.9882H53.2171V78H43ZM50.4925 85.6584H45.6936V80.8969H50.4925V85.6584Z" fill="#414048" />
            <path d="M98.5388 65H96V76.3878H98.5388V65Z" fill="#414048" />
            <path d="M38.4647 0H28V11.2546H38.4647V0Z" fill="#414048" />
        </svg>
    );
};
