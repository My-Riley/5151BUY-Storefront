'use client';

import React, { useRef, useEffect } from 'react';
import styled from '@emotion/styled';
import { useTranslation } from 'next-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { XIcon } from 'lucide-react';
import { Stack } from '@/src/components/atoms/Stack';
import { TP } from '@/src/components/atoms/TypoGraphy';
import { useOutsideClick } from '@/src/util/hooks/useOutsideClick';

interface SizeGuideModalProps {
    isOpen: boolean;
    onClose: () => void;
    content: string;
}

export const SizeGuideModal: React.FC<SizeGuideModalProps> = ({ isOpen, onClose, content }) => {
    const { t } = useTranslation('products');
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
                <Modal
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}>
                    <ModalContent
                        ref={ref}
                        initial={{ scale: 0.95, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.95, opacity: 0 }}
                        transition={{ duration: 0.2, ease: 'easeOut' }}>
                        <ModalHeader justifyBetween itemsCenter>
                            <HeaderSpacer />
                            <TitleWrapper>
                                <TP size="2rem" weight={600} color="main">
                                    {t('size-guide')}
                                </TP>
                            </TitleWrapper>
                            <HeaderActions>
                                <CloseButton onClick={onClose} type="button" aria-label="Close">
                                    <XIcon size={30} />
                                </CloseButton>
                            </HeaderActions>
                        </ModalHeader>
                        <TableWrapper>
                            <SizeGuideContent dangerouslySetInnerHTML={{ __html: content }} />
                            <UnitButtonWrapper>
                                <UnitButton type="button">{t('size-guide-unit')}</UnitButton>
                            </UnitButtonWrapper>
                        </TableWrapper>
                        <SizeGuideNotes>
                            <NoteItem>
                                <TP size="1.5rem" weight={400} color="main">
                                    {t('size-guide-note')}
                                </TP>
                            </NoteItem>
                        </SizeGuideNotes>
                        <SizeGuideFooter>
                            <TP size="2rem" weight={600} color="main">
                                {t('size-guide-footer-title')}
                            </TP>
                        </SizeGuideFooter>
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

    @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
        align-items: center;
        padding: 1.5rem 0.75rem;
    }
`;

const ModalContent = styled(motion.div)`
    display: flex;
    flex-direction: column;
    position: relative;
    width: 90%;
    max-width: 900px;
    max-height: 90vh;
    padding: 3.5rem;
    background-color: ${p => p.theme.background.white};
    border-radius: ${p => p.theme.borderRadius || '8px'};
    box-shadow:
        0 10px 40px rgba(0, 0, 0, 0.15),
        0 2px 8px rgba(0, 0, 0, 0.1);
    overflow-y: auto;
    overflow-x: hidden;

    @media (max-width: ${({ theme }) => theme.breakpoints.lg}) {
        width: 95%;
        padding: 2rem;
        max-height: 95vh;
    }

    @media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
        width: 90%;
        max-height: 90vh;
        height: auto;
        border-radius: ${p => p.theme.borderRadius || '8px'};
        padding: 2rem 1.5rem;
    }
`;

const ModalHeader = styled(Stack)`
    width: 100%;
    margin-bottom: 2rem;
    align-items: center;
    position: relative;
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    gap: 1rem;

    @media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
        grid-template-columns: auto 1fr auto;
    }
`;

const HeaderSpacer = styled.div`
    display: flex;
    justify-content: flex-end;
    align-items: center;
`;

const TitleWrapper = styled.div`
    display: flex;
    flex-direction: column;
    align-items: center;
    position: relative;

    &::after {
        content: '';
        position: absolute;
        bottom: -0.5rem;
        left: -0.5rem;
        right: -0.5rem;
        height: 1px;
        background-color: ${({ theme }) => theme.gray(900)};
    }
`;

const HeaderActions = styled(Stack)`
    align-items: center;
    flex-shrink: 0;
    justify-content: flex-end;
`;

const TableWrapper = styled.div`
    position: relative;
    width: 100%;
    margin-top: 1rem;

    @media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
        width: fit-content;
        max-width: 100%;
        margin: 1rem auto 0;
    }
`;

const UnitButtonWrapper = styled.div`
    position: absolute;
    top: -2rem;
    right: 0;
    z-index: 10;
    display: flex;
    align-items: flex-start;
    justify-content: flex-end;

    @media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
        top: -1.25rem;
        right: -0.25rem;
    }
`;

const UnitButton = styled.button`
    background: ${p => p.theme.button.back || '#000000'};
    border: none;
    cursor: default;
    padding: 0.5rem 1rem;
    color: ${p => p.theme.button.front || '#ffffff'};
    border-radius: 4px;
    font-size: 1rem;
    font-weight: 500;
    min-width: 3.5rem;
    height: 2.5rem;
    display: flex;
    align-items: center;
    justify-content: center;
    line-height: 1;
`;

const CloseButton = styled.button`
    background: transparent;
    border: none;
    cursor: pointer;
    padding: 0.75rem;
    margin-top: -3rem;
    margin-right: -2.5rem;
    display: flex;
    align-items: center;
    justify-content: center;
    color: ${({ theme }) => theme.gray(600)};
    flex-shrink: 0;
    width: auto;
    height: auto;
`;

const SizeGuideNotes = styled.div`
    margin-top: 2rem;
    padding-top: 0;
`;

const NoteItem = styled.div`
    margin-bottom: 0.5rem;
    line-height: 1.6;

    &:last-child {
        margin-bottom: 0;
    }
`;

const SizeGuideFooter = styled.div`
    margin-top: 2rem;
    padding-top: 0;
    text-align: center;
    color: ${({ theme }) => theme.gray(700)};
`;

const SizeGuideContent = styled.div`
    color: ${({ theme }) => theme.gray(800)};
    line-height: 1.8;
    font-size: 1rem;
    word-wrap: break-word;
    overflow-wrap: break-word;

    /* 标题样式 */
    h1,
    h2,
    h3,
    h4,
    h5,
    h6 {
        margin-top: 2rem;
        margin-bottom: 1rem;
        font-weight: 600;
        color: ${({ theme }) => theme.gray(900)};
        line-height: 1.3;

        &:first-child {
            margin-top: 0;
        }
    }

    h1 {
        font-size: 2rem;
        border-bottom: 2px solid ${({ theme }) => theme.gray(200)};
        padding-bottom: 0.5rem;

        @media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
            font-size: 1.75rem;
        }
    }

    h2 {
        font-size: 1.75rem;

        @media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
            font-size: 1.5rem;
        }
    }

    h3 {
        font-size: 1.5rem;

        @media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
            font-size: 1.25rem;
        }
    }

    h4 {
        font-size: 1.25rem;

        @media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
            font-size: 1.125rem;
        }
    }

    /* 段落样式 */
    p {
        margin-bottom: 1rem;

        &:last-child {
            margin-bottom: 0;
        }
    }

    /* 图片样式 */
    img {
        display: block;
        max-width: 100%;
        height: auto;
        margin: 1.5rem auto;
        border-radius: 8px;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    }

    /* 列表样式 */
    ul,
    ol {
        margin: 1rem 0;
        padding-left: 2rem;

        li {
            margin-bottom: 0.5rem;
            line-height: 1.6;
        }

        ul,
        ol {
            margin: 0.5rem 0;
        }
    }

    ul {
        list-style-type: disc;

        ul {
            list-style-type: circle;
        }
    }

    ol {
        list-style-type: decimal;
    }

    /* 链接样式 */
    a {
        color: ${({ theme }) => theme.gray(900)};
        text-decoration: underline;
        transition: opacity 0.2s;

        &:hover {
            opacity: 0.7;
        }
    }

    /* 文本格式 */
    strong,
    b {
        font-weight: 600;
        color: ${({ theme }) => theme.gray(900)};
    }

    em,
    i {
        font-style: italic;
    }

    /* 表格样式 */
    table {
        width: 100%;
        margin: 0;
        border-collapse: collapse;
        overflow-x: auto;
        display: block;

        @media (min-width: 768px) {
            display: table;
        }

        @media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
            width: auto;
            margin: 0 auto;
            max-width: 100%;
            display: table;
        }

        thead {
            background-color: transparent;
        }

        th,
        td {
            border: 1px solid ${({ theme }) => theme.gray(300)};
            padding: 0.75rem 1rem;
            text-align: center;
            background-color: ${({ theme }) => theme.background.white};
            color: ${({ theme }) => theme.gray(800)};

            @media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
                padding: 0.5rem 0.75rem;
                font-size: 0.875rem;
            }
        }

        th {
            font-weight: 600;
            color: ${({ theme }) => theme.gray(900)};
            background-color: transparent;
        }

        tr:nth-of-type(even) {
            background-color: ${({ theme }) => theme.background.white};
        }

        tr:hover {
            background-color: ${({ theme }) => theme.background.white};
        }
    }

    /* 引用块样式 */
    blockquote {
        margin: 1.5rem 0;
        padding: 1rem 1.5rem;
        border-left: 4px solid ${({ theme }) => theme.gray(300)};
        background-color: ${({ theme }) => theme.gray(50)};
        color: ${({ theme }) => theme.gray(700)};
        border-radius: 4px;

        p:last-child {
            margin-bottom: 0;
        }
    }

    /* 分隔线样式 */
    hr {
        border: none;
        border-top: 1px solid ${({ theme }) => theme.gray(200)};
        margin: 2rem 0;
    }

    /* 代码样式 */
    code {
        background-color: ${({ theme }) => theme.gray(100)};
        padding: 0.2rem 0.4rem;
        border-radius: 3px;
        font-size: 0.9em;
        font-family: 'Courier New', Courier, monospace;
    }

    pre {
        background-color: ${({ theme }) => theme.gray(100)};
        padding: 1rem;
        border-radius: 4px;
        overflow-x: auto;
        margin: 1rem 0;

        code {
            background-color: transparent;
            padding: 0;
        }
    }
`;
