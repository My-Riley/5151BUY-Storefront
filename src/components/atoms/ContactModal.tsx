'use client';

import React, { useRef, useEffect } from 'react';
import styled from '@emotion/styled';
import { useTranslation } from 'next-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { XIcon } from 'lucide-react';
import { Stack } from '@/src/components/atoms/Stack';
import { TP } from '@/src/components/atoms/TypoGraphy';
import { useOutsideClick } from '@/src/util/hooks/useOutsideClick';

interface ContactModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export const ContactModal: React.FC<ContactModalProps> = ({ isOpen, onClose }) => {
    const { t } = useTranslation('common');
    const ref = useRef<HTMLDivElement>(null);

    useOutsideClick(ref, () => onClose());

    // Prevent body scroll when modal is open
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }

        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [isOpen]);

    return (
        <AnimatePresence>
            {isOpen && (
                <Modal initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <ModalContent ref={ref} column>
                        <CloseButton onClick={onClose} type="button" aria-label="Close">
                            <XIcon size={24} />
                        </CloseButton>
                        <Stack column gap="0.75rem">
                            <TP size="2rem" weight={600}>
                                {t('footer.contact.title')}
                            </TP>
                            <DescriptionText size="1.5rem" weight={400}>
                                {t('footer.contact.description')}
                            </DescriptionText>
                            <ContactInfo column gap="0.75rem">
                                <ContactItem column gap="0.5rem">
                                    <TP size="1.5rem" weight={600}>
                                        {t('footer.contact.email')}:
                                    </TP>
                                    <TP size="1.5rem" weight={400}>
                                        {t('footer.contact.emailAddress')}
                                    </TP>
                                </ContactItem>
                                <ContactItem column gap="0.5rem">
                                    <TP size="1.5rem" weight={600}>
                                        {t('footer.contact.phone')}:
                                    </TP>
                                    <TP size="1.5rem" weight={400}>
                                        {t('footer.contact.phoneNumber')}
                                    </TP>
                                </ContactItem>
                            </ContactInfo>
                        </Stack>
                    </ModalContent>
                </Modal>
            )}
        </AnimatePresence>
    );
};

const Modal = styled(motion.div)`
    position: fixed;
    top: 0;
    left: 0;
    z-index: 2139;
    width: 100vw;
    height: 100vh;

    display: flex;
    justify-content: center;
    align-items: center;

    background-color: ${p => p.theme.background.modal};
`;

const ModalContent = styled(Stack)`
    position: relative;
    width: 90%;
    max-width: 570px;
    padding: 3.5rem;
    background-color: ${p => p.theme.background.white};
    border-radius: ${p => p.theme.borderRadius};
    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);

    @media (max-width: ${({ theme }) => theme.breakpoints.lg}) {
        width: 95%;
        padding: 2rem;
    }
`;

const CloseButton = styled.button`
    position: absolute;
    top: 1rem;
    right: 1rem;
    background: none;
    border: none;
    cursor: pointer;
    padding: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1;
    color: ${p => p.theme.text.main};
`;

const ContactInfo = styled(Stack)`
    margin-top: 0.25rem;
`;

const DescriptionText = styled(TP)`
    white-space: pre-line;
    line-height: 1.6;
`;

const ContactItem = styled(Stack)`
    padding: 0.75rem 0;
    border-bottom: 1px solid ${p => p.theme.gray(200)};

    &:last-child {
        border-bottom: none;
    }
`;
