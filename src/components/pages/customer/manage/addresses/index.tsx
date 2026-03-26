import { Layout } from '@/src/layouts';
import { InferGetServerSidePropsType } from 'next';
import React, { useRef } from 'react';
import { CustomerNavigation } from '../components/CustomerNavigation';
import { AddressBox } from './components/AddressBox';
import { Stack } from '@/src/components/atoms/Stack';
import styled from '@emotion/styled';
import { ContentContainer } from '@/src/components/atoms/ContentContainer';
import { AnimatePresence, motion } from 'framer-motion';
import { AddressForm } from './components/AddressForm';
import { useAddresses } from './hooks';
import { useTranslation } from 'next-i18next';
import { CustomerWrap } from '../../components/shared';
import { baseCountryFromLanguage } from '@/src/util/baseCountryFromLanguage';
import { getServerSideProps } from './props';
import { useChannels } from '@/src/state/channels';
import { useOutsideClick } from '@/src/util/hooks/useOutsideClick';
import { XIcon } from 'lucide-react';

export const AddressesPage: React.FC<InferGetServerSidePropsType<typeof getServerSideProps>> = props => {
    const { t } = useTranslation('customer');
    const ctx = useChannels();
    const { activeCustomer, addressToEdit, deleting, onDelete, onEdit, onModalClose, onSubmitCreate, onSubmitEdit } =
        useAddresses(props.activeCustomer, ctx);

    const country =
        activeCustomer.addresses?.find(a => a.defaultBillingAddress || a.defaultShippingAddress)?.country?.code ??
        baseCountryFromLanguage(ctx.locale);

    const ref = useRef<HTMLDivElement>(null);
    useOutsideClick(ref, () => onModalClose());

    return (
        <Layout categories={props.collections} navigation={props.navigation} pageTitle={t('addressesPageTitle')}>
            <AnimatePresence>
                {addressToEdit && (
                    <Modal initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                        <ModalContent ref={ref} itemsCenter column>
                            <CloseButton
                                onClick={onModalClose}
                                type="button"
                                aria-label={t('addressForm.errors.root.closeButton')}>
                                <XIcon />
                            </CloseButton>
                            <AddressForm
                                onSubmit={onSubmitEdit}
                                availableCountries={props.availableCountries}
                                addressToEdit={addressToEdit}
                                onModalClose={onModalClose}
                                country={country}
                            />
                        </ModalContent>
                    </Modal>
                )}
            </AnimatePresence>
            <ContentContainer>
                <Stack w100 justifyEnd>
                    <CustomerNavigation />
                </Stack>
                <CustomerWrap w100 itemsStart gap="1.75rem">
                    <Wrapper w100 gap="1.5rem">
                        <Stack w100>
                            <AddressForm
                                country={country}
                                onSubmit={onSubmitCreate}
                                availableCountries={props.availableCountries}
                            />
                        </Stack>
                        <Wrap w100 itemsEnd gap="2.5rem">
                            {activeCustomer?.addresses?.map(address => (
                                <AddressBox
                                    key={address.id}
                                    address={address}
                                    onEdit={onEdit}
                                    onDelete={onDelete}
                                    deleting={deleting}
                                />
                            ))}
                        </Wrap>
                    </Wrapper>
                </CustomerWrap>
            </ContentContainer>
        </Layout>
    );
};

const Wrapper = styled(Stack)`
    justify-content: space-between;
    @media (max-width: ${({ theme }) => theme.breakpoints.lg}) {
        flex-direction: column-reverse;
    }
`;

const Wrap = styled(Stack)`
    overflow: auto;
    max-height: 80vh;
    padding: 1.75rem 0.5rem;

    @media (min-width: ${({ theme }) => theme.breakpoints.lg}) {
        flex-direction: column;
    }

    ::-webkit-scrollbar {
        height: 0.8rem;
        width: 0.8rem;
    }

    ::-webkit-scrollbar-track {
        background: transparent;
    }

    ::-webkit-scrollbar-thumb {
        background: ${p => p.theme.gray(200)};
        border-radius: 1rem;
    }

    ::-webkit-scrollbar-thumb:hover {
        background: ${p => p.theme.gray(400)};
    }
`;

const ModalContent = styled(Stack)`
    position: relative;
    width: 90%;
    max-width: 600px;
    max-height: 90vh;
    overflow-y: auto;
    padding: 3.5rem;
    background-color: ${p => p.theme.background.white};
    border-radius: ${p => p.theme.borderRadius};
    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);

    /* 隐藏滚动条但保持滚动功能 */
    scrollbar-width: none; /* Firefox */
    -ms-overflow-style: none; /* IE and Edge */

    &::-webkit-scrollbar {
        display: none; /* Chrome, Safari, Opera */
    }

    @media (max-width: ${({ theme }) => theme.breakpoints.lg}) {
        width: 95%;
        padding: 2rem;
        max-height: 95vh;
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
`;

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
