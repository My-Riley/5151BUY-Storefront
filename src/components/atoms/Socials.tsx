import React from 'react';
import { Stack } from './Stack';
import { Facebook, Instagram, X, Youtube } from 'lucide-react';
import { Link } from '@/src/components/atoms';
import styled from '@emotion/styled';
import { TikTok } from '@/src/assets/svg/TikTok';

const socialHrefs = [
    { href: 'https://www.facebook.com/', icon: <Facebook size="3rem" />, ariaLabel: 'Facebook' },
    { href: 'https://x.com/', icon: <X size="3rem" />, ariaLabel: 'X' },
    { href: 'https://www.instagram.com/', icon: <Instagram size="3rem" />, ariaLabel: 'Instagram' },
    { href: 'https://www.youtube.com/', icon: <Youtube size="3rem" />, ariaLabel: 'Youtube' },
    { href: 'https://www.tiktok.com/', icon: <TikTok size="3rem" />, ariaLabel: 'TikTok' },
];

export const Socials: React.FC = () => {
    return (
        <Container gap="1rem" justifyEnd>
            {socialHrefs.map(({ href, icon, ariaLabel }) => (
                <StyledLink aria-label={ariaLabel} external key={href} href={href}>
                    {icon}
                </StyledLink>
            ))}
        </Container>
    );
};

const StyledLink = styled(Link)`
    height: max-content;
    color: inherit;
`;

const Container = styled(Stack)`
    color: ${({ theme }) => theme.gray(800)};
    @media (min-width: ${p => p.theme.breakpoints.ssm}) {
        gap: 3.5rem;
    }
`;
