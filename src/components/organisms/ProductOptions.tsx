import styled from '@emotion/styled';
import { TP, Stack } from '@/src/components/atoms';
import { AnimatePresence, motion } from 'framer-motion';
import { ProductOptionsGroup } from '@/src/state/product/types';
import { Ruler } from 'lucide-react';
import { isSizeGroup } from '@/src/util/sizeSorter';
import { useTranslation } from 'next-i18next';

interface ProductOptionsProps {
    productOptionsGroups: ProductOptionsGroup[];
    handleClick: (groupId: string, optionId: string) => void;
    addingError?: string;
    sizeGuide?: string;
    onSizeGuideClick?: () => void;
}

export const ProductOptions: React.FC<ProductOptionsProps> = ({
    productOptionsGroups,
    handleClick,
    addingError,
    sizeGuide,
    onSizeGuideClick,
}) => {
    const { t } = useTranslation('products');

    return (
        <Stack column gap="2.5rem">
            {productOptionsGroups?.map((og, i) => {
                const groupName = (og.name || '').toLowerCase();
                const groupCode = (og as any).code ? String((og as any).code).toLowerCase() : '';
                const isSize = isSizeGroup(groupName, groupCode);
                const showSizeGuide = isSize && sizeGuide && onSizeGuideClick;

                return og.options.length ? (
                    <StyledStack key={i} column gap="1.5rem">
                        <OptionHeader justifyBetween itemsCenter>
                            <TP capitalize>{og.name}</TP>
                            {showSizeGuide && (
                                <SizeGuideButton onClick={onSizeGuideClick}>
                                    <Ruler size={18} />
                                    <SizeGuideText upperCase>{t('size-guide')}</SizeGuideText>
                                </SizeGuideButton>
                            )}
                        </OptionHeader>
                        <StyledStack gap="1rem">
                            {og.options.map((o, j) => {
                                const groupName = (og.name || '').toLowerCase();
                                const groupCode = (og as any).code ? String((og as any).code).toLowerCase() : '';
                                const isColorGroup = ['color', 'colour', 'kolor'].some(
                                    k => groupName.includes(k) || groupCode.includes(k),
                                );
                                if (isColorGroup) {
                                    return (
                                        <ColorSwatch
                                            outOfStock={!(o.stockLevel > 0)}
                                            key={o.name + j}
                                            onClick={() => handleClick(og.id, o.id)}
                                            color={o.name}
                                            selected={o.isSelected}
                                        />
                                    );
                                }
                                return (
                                    <SizeSelector
                                        outOfStock={!(o.stockLevel > 0)}
                                        key={o.name + j}
                                        onClick={() => handleClick(og.id, o.id)}
                                        selected={o.isSelected}>
                                        {o.name}
                                    </SizeSelector>
                                );
                            })}
                        </StyledStack>
                    </StyledStack>
                ) : null;
            })}
            <AnimatePresence>
                {addingError && (
                    <NoVariantInfo
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.2 }}>
                        <Error size="1.25rem">{addingError}</Error>
                    </NoVariantInfo>
                )}
            </AnimatePresence>
        </Stack>
    );
};

const Error = styled(TP)`
    color: ${({ theme }) => theme.error};
`;

const NoVariantInfo = styled(motion.div)``;

const VariantButton = styled.button`
    width: 9.5rem;
    padding: 1.5rem 0;
    border: none;
    outline: 0;
`;

const ColorSwatch = styled(VariantButton)<{ color: string; outOfStock: boolean; selected: boolean }>`
    width: 3rem;
    background-color: ${p => p.color};
    outline: 1px solid ${p => p.theme.outline};
    height: 3rem;
    cursor: pointer;
    ${p => p.outOfStock && `opacity: 0.5;`}
    ${p => p.selected && `outline: 2px solid ${p.theme.gray(1000)};`}
`;

const SizeSelector = styled(VariantButton)<{ selected: boolean; outOfStock: boolean }>`
    background: ${p => p.theme.gray(0)};
    color: ${p => p.theme.gray(900)};
    :hover {
        background: ${p => p.theme.gray(500)};
        color: ${p => p.theme.gray(0)};
    }
    ${p =>
        p.selected ? `background: ${p.theme.button.back}; color: ${p.theme.gray(0)};` : p.outOfStock && `opacity: 0.5;`}
`;

const StyledStack = styled(Stack)`
    justify-content: center;
    align-items: center;
    flex-wrap: wrap;

    @media (min-width: 1024px) {
        justify-content: flex-start;
        align-items: flex-start;
    }
`;

const OptionHeader = styled(Stack)`
    width: 100%;
    align-items: center;
`;

const SizeGuideText = styled(TP)`
    font-size: 1.25rem;

    @media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
        font-size: 1rem;
    }
`;

const SizeGuideButton = styled.button`
    display: flex;
    align-items: center;
    gap: 0.25rem;
    background: none;
    border: none;
    cursor: pointer;
    padding: 0;
    transition: all 0.2s ease;
    margin-left: auto;

    &:hover {
        opacity: 0.7;
    }

    &:active {
        transform: scale(0.98);
    }

    svg {
        flex-shrink: 0;
        color: ${({ theme }) => theme.text.main};
        transition: color 0.2s ease;
    }

    &:hover svg {
        opacity: 0.7;
    }
`;
