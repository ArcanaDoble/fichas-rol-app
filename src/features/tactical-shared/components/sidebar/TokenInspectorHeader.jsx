import React from 'react';
import { Circle, PenTool, Sparkles, Square } from 'lucide-react';
import { getCardDisplayImage } from '../../../../utils/cardImages';
import { isCombatTokenItem } from '../../legacyCombatRules';
import { CardImageWithLoader, TokenImageWithLoader } from '../TacticalAssetImage';
import './TokenInspectorHeader.css';

function ItemPreview({ token, BoardDieVisual, BoardMarkerVisual }) {
    const iconClass = 'w-10 h-10 drop-shadow-[0_0_12px_currentColor]';
    switch (token.type) {
        case 'light':
            return <Sparkles className={iconClass} />;
        case 'wall':
            return <PenTool className={iconClass} />;
        case 'geometry': {
            const Shape = token.shapeType === 'circle' ? Circle : Square;
            return <Shape className={iconClass} />;
        }
        case 'card':
            return <CardImageWithLoader src={getCardDisplayImage(token)} label={token.name || 'Carta'}
                className="w-full h-full" imageClassName="w-full h-full object-contain p-1" />;
        case 'boardMarker':
            return <BoardMarkerVisual marker={{ ...token, width: 80, height: 80 }} />;
        case 'boardDie':
            return <BoardDieVisual die={{ ...token, width: 80, height: 80 }} enableRollPhysics={false} />;
        default:
            return <TokenImageWithLoader src={token.portrait || token.img} label={token.name || 'Token'} className="w-full h-full"
                imageClassName="w-full h-full object-contain p-1.5 transition-transform duration-500 group-hover:scale-110" />;
    }
}

export function TokenInspectorHeader({ token, BoardDieVisual, BoardMarkerVisual }) {
    const portrait = isCombatTokenItem(token) && (token.portrait || (token.isCircular && token.img));
    const frame = token.type === 'card' ? 'w-20 h-28 rounded-lg' : token.type === 'boardMarker' ? 'w-20 h-20 rounded-full' : 'w-20 h-20 rounded-xl';

    return (
        <header className={`-mt-6 -mx-6 text-center border-b border-slate-800/50 ${portrait
            ? 'token-inspector-portrait'
            : 'flex flex-col items-center gap-4 py-10 bg-gradient-to-b from-slate-900/20 to-transparent'}`}>
            {portrait ? (
                <div key={portrait} className="token-inspector-portrait__art" aria-hidden="true">
                    <TokenImageWithLoader src={portrait} className="h-full w-full" imageClassName="token-inspector-portrait__image" />
                </div>
            ) : (
                <div className={`${frame} bg-[#0b1120] border border-slate-800 overflow-hidden shrink-0 flex items-center justify-center text-[#c8aa6e] shadow-2xl relative group ring-1 ring-slate-800/40`}>
                    <ItemPreview token={token} BoardDieVisual={BoardDieVisual} BoardMarkerVisual={BoardMarkerVisual} />
                </div>
            )}
            <div className={`space-y-1.5 ${portrait ? 'token-inspector-portrait__caption' : ''}`}>
                <h4 className="text-[#f0e6d2] font-fantasy text-2xl tracking-widest uppercase drop-shadow-lg leading-none">
                    {token.name}
                </h4>
                <div className="flex items-center justify-center gap-3">
                    <div className="h-px w-4 bg-gradient-to-r from-transparent to-[#c8aa6e]/40" />
                    <span className={`text-[10px] uppercase font-black tracking-[0.25em] ${portrait ? 'text-[#bda77c]' : 'text-[#c8aa6e]/60'}`}>
                        {token.layer} Layer
                    </span>
                    <div className="h-px w-4 bg-gradient-to-l from-transparent to-[#c8aa6e]/40" />
                </div>
            </div>
        </header>
    );
}
