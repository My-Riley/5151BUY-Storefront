import { US, VN, CN } from 'country-flag-icons/react/3x2';
import React from 'react';

export const getFlagByCode = (langCode: string | undefined, isCurrent?: boolean) => {
    switch (langCode) {
        case 'vi':
            return (
                <>
                    <VN className="no-default-fill" />
                    {!isCurrent && <p>Tiếng Việt</p>}
                </>
            );
        case 'zh':
            return (
                <>
                    <CN className="no-default-fill" />
                    {!isCurrent && <p>中文</p>}
                </>
            );
        case 'en':
        default:
            return (
                <>
                    <US className="no-default-fill" />
                    {!isCurrent && <p>English</p>}
                </>
            );
    }
};

export const getCountryByCode = (countryCode: string | undefined) => {
    switch (countryCode) {
        case 'us':
        case 'en':
            return (
                <>
                    <US className="no-default-fill" />
                    <p>United States</p>
                </>
            );
        case 'vn':
        case 'vi':
            return (
                <>
                    <VN className="no-default-fill" />
                    <p>Vietnam</p>
                </>
            );
        case 'cn':
        case 'zh':
            return (
                <>
                    <CN className="no-default-fill" />
                    <p>China</p>
                </>
            );
        default:
            return (
                <>
                    <US className="no-default-fill" />
                    <p>United States</p>
                </>
            );
    }
};
