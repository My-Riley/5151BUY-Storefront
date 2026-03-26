import { CollectionTileType } from '@/src/graphql/selectors';
import { RootNode } from '@/src/util/arrayToTree';
import { Link, Stack, TH2 } from '@/src/components/atoms';
import styled from '@emotion/styled';
import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

export const NavigationLinks: React.FC<{ collection: RootNode<CollectionTileType>['children'][number] }> = ({
    collection,
}) => {
    const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());

    const toggleExpand = (itemId: string, e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setExpandedItems(prev => {
            const newSet = new Set(prev);
            if (newSet.has(itemId)) {
                newSet.delete(itemId);
            } else {
                newSet.add(itemId);
            }
            return newSet;
        });
    };

    const level1Slug = collection.slug;

    return (
        <Stack column gap="1.5rem">
            <TH2>{collection.name}</TH2>
            <Stack column>
                {collection.children.map(cc => {
                    const href = `/collections/${level1Slug}/${cc.slug}`;
                    const hasChildren = cc.children && cc.children.length > 0;
                    const isExpanded = expandedItems.has(cc.id);

                    return (
                        <Stack key={cc.name + '1'} column>
                            <Stack itemsCenter style={{ padding: '0.5rem', gap: '0.5rem' }}>
                                <NavigationLink href={href}>{cc.name}</NavigationLink>
                                {hasChildren && (
                                    <ExpandButton onClick={e => toggleExpand(cc.id, e)}>
                                        {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                                    </ExpandButton>
                                )}
                            </Stack>
                            {hasChildren && isExpanded && (
                                <Stack column style={{ marginLeft: '1.5rem' }}>
                                    {cc.children.map(ccc => {
                                        const childHref = `/collections/${level1Slug}/${cc.slug}/${ccc.slug}`;
                                        return (
                                            <Stack key={ccc.name + '2'} style={{ padding: '0.5rem' }}>
                                                <SubNavigationLink href={childHref}>{ccc.name}</SubNavigationLink>
                                            </Stack>
                                        );
                                    })}
                                </Stack>
                            )}
                        </Stack>
                    );
                })}
            </Stack>
        </Stack>
    );
};

const NavigationLink = styled(Link)`
    display: flex;
    align-items: center;
    justify-content: center;
    color: ${p => p.theme.text.inactive};

    font-weight: 700;
    font-size: 1.5rem;
    white-space: nowrap;

    &:hover {
        color: ${p => p.theme.text.main};
    }
`;

const SubNavigationLink = styled(Link)`
    display: flex;
    align-items: center;
    justify-content: center;
    color: ${p => p.theme.text.inactive};

    font-weight: 600;
    font-size: 1.3rem;
    white-space: nowrap;

    &:hover {
        color: ${p => p.theme.text.main};
    }
`;

const ExpandButton = styled.button`
    display: flex;
    align-items: center;
    justify-content: center;
    background: transparent;
    border: none;
    cursor: pointer;
    padding: 0.25rem;
    color: ${p => p.theme.text.inactive};
    transition: color 0.2s ease;

    &:hover {
        color: ${p => p.theme.text.main};
    }
`;
