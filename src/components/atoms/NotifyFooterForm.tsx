import React, { useState } from 'react';
import styled from '@emotion/styled';

import { SendHorizonal } from 'lucide-react';
import { SubmitHandler, useForm } from 'react-hook-form';
import { useTranslation } from 'next-i18next';
import { ContactModal } from './ContactModal';

type NotifyForm = { email: string };
export const NotifyFooterForm = () => {
    const { t } = useTranslation('common');
    const { register, handleSubmit } = useForm<NotifyForm>();
    const [isModalOpen, setIsModalOpen] = useState(false);

    const onSubmit: SubmitHandler<NotifyForm> = () => {
        // Show contact modal instead of alert
        setIsModalOpen(true);
    };

    return (
        <>
            <NotifyWrapper onSubmit={handleSubmit(onSubmit)}>
                <input
                    {...register('email', {
                        required: true,
                        pattern: {
                            value: /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,4}$/,
                            message: '',
                        },
                    })}
                    type="text"
                    placeholder={t('footer.notify.placeholder')}
                />
                <button type="submit" style={{ display: 'flex', alignItems: 'center' }}>
                    <SendHorizonal size="2rem" />
                </button>
            </NotifyWrapper>
            <ContactModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
        </>
    );
};

const NotifyWrapper = styled.form`
    display: flex;
    align-items: center;
    width: max-content;
    height: max-content;
    padding: 1rem 1.2rem;
    border: 1px solid ${({ theme }) => theme.gray(500)};
    input {
        border: none;
        outline: none;
    }
    svg {
        color: ${({ theme }) => theme.gray(600)};
        cursor: pointer;
    }
    button {
        background: transparent;
        border: none;
    }
`;
