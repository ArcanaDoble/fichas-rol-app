import { getTerrainMovementCost } from './tarTerrain';
import { nanoid } from 'nanoid';
import { getCardStackIds, isCardContainerItem, isCardItem } from '../../utils/cardBoard';
import { syncTokenWithSheet } from './tokenSheetSync';
import {
    MOBILE_TACTICAL_MOVE_RANGE, canCombatTokenActNow, getCardCenter,
    getCombatRenderPlacementAtPosition, getDefaultTokenDimensions,
    getMobileTacticalMoveOptions, getTokenProneStatusMeta, isBoardDieItem,
    isBoardMarkerItem, isCombatTokenItem, isMobileTacticalMoveToken,
    isPointInsideExpandedItem, isTokenDerribado, normalizeTokenStatusIds,
} from './legacyCombatRules';
import { WORLD_SIZE, snapWorldPositionToGrid } from './spatial';
import { ACTIVE_BOARD_DIE_ROLL_IDS } from '../../utils/boardDiceRuntime';
import { canControlToken, isCanvasCombatRoundActive } from './tokenControlUtils';
import {
    getHiddenSafeMovementPreviewItems,
    removeHiddenStatusFromToken,
    resolveHiddenDetectionAlongMovement,
} from './tokenVisibilityAccess';
import { createAreaSceneItem, getTerrainAreaDefinition } from './areaPlacementSystem';
import { createTreeScenery, getTreeAsset } from './scenery';

/** Frozen token and item commands shared by the legacy tactical host. */
export const createCanvasTokenController = ({
    accesorios,
    activeLayer,
    activeScenario,
    activeScenarioRef,
    applySangradoSpeedPenalty,
    armaduras,
    armas,
    boardCardHandTransferRef,
    cardStackQuickActionBlockUntilRef,
    clearBoardHandHoverSuppression,
    combatRuntime,
    containerRef,
    currentUserId,
    focusedTargetId,
    getEventCoords,
    getItemInteractionSnapshot,
    gridConfig,
    habilidades,
    handleModeItemDrop,
    isBoardMode,
    isScenePickupItem,
    isMobile,
    isPlayerView,
    isUsablePendingTurnState,
    lastActionTimeRef,
    lastSelectedIdRef,
    lastTouchTokenInteractionRef,
    offset,
    openBoardCardPreview,
    pendingTurnState,
    pendingTurnStateRef,
    playerName,
    queueSangradoSpeedAnimation,
    resizingTokenId,
    safePersistItems,
    selectedTokenIds,
    setActiveBoardHandTokenId,
    setActiveScenario,
    setActiveLayer,
    setActiveTab,
    setCombatOccupancyFeedback,
    setDragVisualOrigin,
    setDraggedTokenId,
    setFocusedTargetId,
    setMobileMoveHoverCellKey,
    setPendingTurnState,
    setResizingTokenId,
    setRotatingTokenId,
    setSelectedTokenIds,
    setTargetingState,
    setTokenDragStart,
    setTokenOriginalPos,
    startBoardCardLongPressPreview,
    targetingState,
    triggerToast,
    updateItem,
    zoom,
    createImageToken = token => token,
    syncTokenWithSheet: syncModeTokenWithSheet = syncTokenWithSheet,
}) => {
    const addTreeToCanvas = (assetId, visionMode) => {
        const scenario = activeScenarioRef.current || activeScenario;
        const asset = getTreeAsset(assetId);
        if (!scenario || !asset || isPlayerView || isBoardMode) return;
        const width = (Number(gridConfig.cellWidth) || 50) * 2;
        const height = (Number(gridConfig.cellHeight) || 50) * 2;
        const centered = { x: WORLD_SIZE / 2 - offset.x / zoom - width / 2,
            y: WORLD_SIZE / 2 - offset.y / zoom - height / 2 };
        const position = gridConfig.snapToGrid ? snapWorldPositionToGrid(centered, gridConfig, { width, height }) : centered;
        const tree = createTreeScenery(asset, position, gridConfig, visionMode);
        const items = [...(scenario.items || []), tree];
        setActiveScenario(prev => prev?.id === scenario.id ? { ...prev, items } : prev);
        setSelectedTokenIds([tree.id]);
        setActiveLayer?.('MAP');
        setActiveTab?.('INSPECTOR');
        safePersistItems(scenario.id, items, scenario.items, [tree.id]);
    };

const addTokenToCanvas = (tokenUrl) => {
        const currentScenario = activeScenarioRef.current || activeScenario;
        if (!currentScenario) return;

        // Calcular posición central basada en el offset actual y zoom para que aparezca en el centro de la pantalla visible
        // Calcular posición central basada en el offset actual y zoom para que aparezca en el centro de la pantalla visible
        // P_mundo = CentroMundo - (Offset / Zoom)
        // El centro del div WORLD está en (WORLD_SIZE/2, WORLD_SIZE/2)

        const centerX = (WORLD_SIZE / 2) - (offset.x / zoom);
        const centerY = (WORLD_SIZE / 2) - (offset.y / zoom);

        // Centrar el token en ese punto (restando la mitad de su tamaño)
        const defaultTokenDimensions = getDefaultTokenDimensions(gridConfig);
        const w = defaultTokenDimensions.width;
        const h = defaultTokenDimensions.height;

        const centeredSpawn = { x: centerX - (w / 2), y: centerY - (h / 2) };
        const spawnPosition = gridConfig.snapToGrid
            ? snapWorldPositionToGrid(centeredSpawn, gridConfig, { width: w, height: h }, { centerInCell: true })
            : centeredSpawn;

        const newToken = createImageToken({
            id: `token-${nanoid()}`,
            x: spawnPosition.x,
            y: spawnPosition.y,
            width: w,
            height: h,
            img: tokenUrl,
            rotation: 0,
            layer: 'TOKEN',
            name: 'Token', // Nombre por defecto
            status: [], // Array de IDs de estados
            hasVision: true,
            visionRadius: 300,
        }, currentScenario);

        const nextItems = [...(currentScenario.items || []), newToken];
        setActiveScenario(prev => (
            prev?.id === currentScenario.id
                ? { ...prev, items: nextItems }
                : prev
        ));
        safePersistItems(currentScenario.id, nextItems, currentScenario.items, [newToken.id]);
    };

    const consumeMobileMoveTemplateEvent = (event, options = {}) => {
        event?.stopPropagation?.();
        if (options.preventDefault !== false) {
            event?.preventDefault?.();
        }
        event?.nativeEvent?.stopImmediatePropagation?.();
    };

    const blocksMovementWhileProne = token => isBoardMode ? isTokenDerribado(token) : normalizeTokenStatusIds(token?.status).some(status => (typeof status === 'string' ? status : status?.id) === 'derribado');

    const shouldUseMobileTacticalMove = (token, items = []) => {
        const currentScenario = activeScenarioRef.current || activeScenario;
        const isCombatActive = isCanvasCombatRoundActive(currentScenario);
        return (
            isMobile &&
            !isBoardMode &&
            isCombatActive &&
            activeLayer === 'TABLETOP' &&
            isMobileTacticalMoveToken(token) &&
            !combatRuntime?.forcedMovement?.isActive(token?.id) &&
            !blocksMovementWhileProne(token) &&
            canCombatTokenActNow(token, items, currentScenario)
        );
    };

    const canUseBoardMobileTacticalMove = (token) => (
        isMobile &&
        isBoardMode &&
        activeLayer === 'TABLETOP' &&
        isMobileTacticalMoveToken(token) &&
        (
            !isPlayerView ||
            (Array.isArray(token?.controlledBy) && token.controlledBy.includes(playerName))
        )
    );

    const getBoardMobileTacticalMoveOptions = (token, items = []) => (
        getMobileTacticalMoveOptions(token, getHiddenSafeMovementPreviewItems(token, items), gridConfig, MOBILE_TACTICAL_MOVE_RANGE, {
            requireCombatActive: false,
            validateOccupancy: true,
            validateWalls: true,
            allowInactiveOccupancy: true,
        })
    );

    const getCanvasMobileTacticalMoveOptions = (token, items = []) => {
        const pending = isUsablePendingTurnState(pendingTurnStateRef.current)
            && pendingTurnStateRef.current.tokenId === token?.id
            ? pendingTurnStateRef.current
            : null;
        const available = Math.max(
            0,
            Number(combatRuntime?.getAvailableMovement?.(token?.id)) || 0,
        );
        const remaining = Math.max(0, available - (Number(pending?.moveCost) || 0));
        return getMobileTacticalMoveOptions(
            token,
            getHiddenSafeMovementPreviewItems(token, items),
            gridConfig,
            remaining,
        );
    };

    const handleMobileTacticalMoveCell = (event, tokenId, targetCell) => {
        consumeMobileMoveTemplateEvent(event);

        const scenario = activeScenarioRef.current || activeScenario;
        if (!scenario || !tokenId || !targetCell) return;

        const token = scenario.items.find(item => item.id === tokenId);
        if (!shouldUseMobileTacticalMove(token, scenario.items)) {
            triggerToast("Movimiento no disponible", "Este token no puede desplazarse ahora", 'warning');
            return;
        }

        const option = getCanvasMobileTacticalMoveOptions(token, scenario.items)
            .find(candidate => candidate.cell.x === targetCell.x && candidate.cell.y === targetCell.y);
        if (!option) return;

        let nextPosition = option.nextPosition;
        let stepCost = Math.max(1, option.cost || 1);
        const hiddenResolution = resolveHiddenDetectionAlongMovement({
            movingToken: token,
            from: { x: token.x, y: token.y },
            to: nextPosition,
            items: scenario.items,
            config: gridConfig,
        });
        if (hiddenResolution.detected) {
            nextPosition = hiddenResolution.finalPosition;
            stepCost = hiddenResolution.spentCost;
            const revealedIds = new globalThis.Set(hiddenResolution.revealedTokenIds);
            const revealOnlyItems = scenario.items.map((item) => (
                revealedIds.has(item.id) ? removeHiddenStatusFromToken(item) : item
            ));
            safePersistItems(scenario.id, revealOnlyItems, scenario.items, hiddenResolution.revealedTokenIds);
            triggerToast(
                'Oculto descubierto',
                hiddenResolution.blocked
                    ? 'El contacto revela la presencia, pero la casilla sigue ocupada y el paso no se consume.'
                    : 'El contacto a alcance Toque revela al token y detiene la ruta.',
                'warning',
            );
        }

        if (isPlayerView) {
            const pending = isUsablePendingTurnState(pendingTurnStateRef.current) && pendingTurnStateRef.current.tokenId === tokenId
                ? pendingTurnStateRef.current
                : null;
            const turnStartX = pending ? pending.startX : token.x;
            const turnStartY = pending ? pending.startY : token.y;
            const geometricMoveCost = getTerrainMovementCost({ token,
                from: { x: turnStartX, y: turnStartY }, to: nextPosition, items: scenario.items, config: gridConfig });
            const moveCost = hiddenResolution.detected
                ? (Math.max(0, Number(pending?.moveCost) || 0) + stepCost)
                : geometricMoveCost;

            const nextItems = hiddenResolution.detected
                ? hiddenResolution.items
                : scenario.items.map(item => (
                    item.id === tokenId
                        ? { ...item, x: nextPosition.x, y: nextPosition.y }
                        : item
                ));

            setActiveScenario(prev => prev ? { ...prev, items: nextItems } : prev);
            setSelectedTokenIds([tokenId]);
            lastSelectedIdRef.current = tokenId;
            setMobileMoveHoverCellKey(null);
            setPendingTurnState(prev => {
                const isSameToken = prev && prev.tokenId === tokenId;
                const actionCost = isSameToken ? (Number(prev.actionCost) || 0) : 0;
                const hasActions = isSameToken && Array.isArray(prev.actions) && prev.actions.length > 0;

                if (moveCost <= 0 && actionCost <= 0 && !hasActions) return null;

                return {
                    ...(isSameToken ? prev : {
                        tokenId,
                        startX: token.x,
                        startY: token.y,
                        actionCost: 0,
                        actions: []
                    }),
                    tokenId,
                    x: nextPosition.x,
                    y: nextPosition.y,
                    moveCost
                };
            });
            return;
        }

        let movedToken = {
            ...token,
            x: nextPosition.x,
            y: nextPosition.y,
            velocidad: (Number(token.velocidad) || 0) + stepCost
        };
        let sangradoAnimation = null;

        if (gridConfig.isCombatActive) {
            const sangradoPenalty = applySangradoSpeedPenalty(movedToken, stepCost);
            movedToken = sangradoPenalty.token;
            if (sangradoPenalty.lostVida > 0) {
                sangradoAnimation = {
                    token: movedToken,
                    lostVida: sangradoPenalty.lostVida
                };
            }
        }

        const nextItems = (hiddenResolution.detected ? hiddenResolution.items : scenario.items).map(item => (
            item.id === tokenId ? { ...movedToken, status: item.status } : item
        ));

        if (handleModeItemDrop?.({
            draggedItemId: tokenId,
            finalItems: nextItems,
            interactionOriginalItems: scenario.items,
            scenarioId: scenario.id,
        })) {
            setSelectedTokenIds([tokenId]);
            lastSelectedIdRef.current = tokenId;
            setPendingTurnState(null);
            setMobileMoveHoverCellKey(null);
            if (sangradoAnimation) {
                queueSangradoSpeedAnimation(sangradoAnimation.token, sangradoAnimation.lostVida, { shared: true });
            }
            return;
        }

        if (scenario.rulesSystem === 'campaign' && combatRuntime?.combatState?.participants?.[tokenId]) {
            setMobileMoveHoverCellKey(null);
            return combatRuntime.confirmMovement(tokenId, {
                from: { x: token.x, y: token.y }, to: nextPosition, cost: stepCost,
                revealedTokenIds: hiddenResolution.revealedTokenIds,
            });
        }

        setActiveScenario(prev => prev ? { ...prev, items: nextItems } : prev);
        setSelectedTokenIds([tokenId]);
        lastSelectedIdRef.current = tokenId;
        setPendingTurnState(null);
        setMobileMoveHoverCellKey(null);
        safePersistItems(scenario.id, nextItems, scenario.items, [tokenId]);

        if (sangradoAnimation) {
            queueSangradoSpeedAnimation(sangradoAnimation.token, sangradoAnimation.lostVida, { shared: true });
        }
    };

    const handleBoardMobileTacticalMoveCell = (event, tokenId, targetCell) => {
        consumeMobileMoveTemplateEvent(event);

        const scenario = activeScenarioRef.current || activeScenario;
        if (!scenario || !tokenId || !targetCell) return;

        const token = scenario.items.find(item => item.id === tokenId);
        if (!canUseBoardMobileTacticalMove(token)) {
            triggerToast("Movimiento no disponible", "No puedes desplazar este token", 'warning');
            return;
        }

        const option = getBoardMobileTacticalMoveOptions(token, scenario.items)
            .find(candidate => candidate.cell.x === targetCell.x && candidate.cell.y === targetCell.y);
        if (!option) return;

        const hiddenResolution = resolveHiddenDetectionAlongMovement({
            movingToken: token, from: { x: token.x, y: token.y }, to: option.nextPosition,
            items: scenario.items, config: gridConfig,
        });
        const destination = hiddenResolution.detected ? hiddenResolution.finalPosition : option.nextPosition;
        const nextItems = hiddenResolution.items.map(item => (
            item.id === tokenId
                ? { ...item, x: destination.x, y: destination.y }
                : item
        ));

        setActiveScenario(prev => prev ? { ...prev, items: nextItems } : prev);
        setSelectedTokenIds([tokenId]);
        setActiveBoardHandTokenId(tokenId);
        lastSelectedIdRef.current = tokenId;
        setMobileMoveHoverCellKey(null);
        safePersistItems(scenario.id, nextItems, scenario.items, [...new Set([tokenId, ...hiddenResolution.revealedTokenIds])]);
        if (hiddenResolution.detected) {
            triggerToast?.('Oculto descubierto', hiddenResolution.blocked
                ? 'La casilla está ocupada: la ruta se detiene antes de entrar.'
                : 'El contacto a alcance Toque revela al token y detiene la ruta.', 'warning');
        }
    };

    const handleCancelMobileTacticalMove = (event, tokenId) => {
        consumeMobileMoveTemplateEvent(event);

        const scenario = activeScenarioRef.current || activeScenario;
        const pending = isUsablePendingTurnState(pendingTurnStateRef.current) && pendingTurnStateRef.current.tokenId === tokenId
            ? pendingTurnStateRef.current
            : null;
        if (!scenario || !pending) return;

        const startX = Number.isFinite(Number(pending.startX)) ? Number(pending.startX) : pending.x;
        const startY = Number.isFinite(Number(pending.startY)) ? Number(pending.startY) : pending.y;
        const nextItems = scenario.items.map(item => (
            item.id === tokenId ? { ...item, x: startX, y: startY } : item
        ));

        setActiveScenario(prev => prev ? { ...prev, items: nextItems } : prev);
        setSelectedTokenIds([tokenId]);
        lastSelectedIdRef.current = tokenId;
        setMobileMoveHoverCellKey(null);
        setPendingTurnState(prev => {
            if (!prev || prev.tokenId !== tokenId) return prev;

            const actionCost = Number(prev.actionCost) || 0;
            const hasActions = Array.isArray(prev.actions) && prev.actions.length > 0;
            if (actionCost <= 0 && !hasActions) return null;

            return {
                ...prev,
                x: startX,
                y: startY,
                moveCost: 0
            };
        });
        triggerToast("Movimiento cancelado", "La previsualización vuelve al inicio del turno", 'info');
    };

    const handleConfirmMobileTacticalMove = async (event, tokenId, options = {}) => {
        consumeMobileMoveTemplateEvent(event);

        const scenario = activeScenarioRef.current || activeScenario;
        const pending = isUsablePendingTurnState(pendingTurnStateRef.current) && pendingTurnStateRef.current.tokenId === tokenId
            ? pendingTurnStateRef.current
            : null;
        if (!scenario || !pending) return false;

        const token = scenario.items.find(item => item.id === tokenId);
        if (!token) return false;

        const startX = Number.isFinite(Number(pending.startX)) ? Number(pending.startX) : token.x;
        const startY = Number.isFinite(Number(pending.startY)) ? Number(pending.startY) : token.y;
        const finalX = Number.isFinite(Number(pending.x)) ? Number(pending.x) : token.x;
        const finalY = Number.isFinite(Number(pending.y)) ? Number(pending.y) : token.y;
        const cost = Math.max(0, Number(pending.moveCost) || 0);
        const isExceptional = Boolean(options.isExceptional || pending.isExceptional);

        if (combatRuntime?.confirmMovement) {
            const confirmed = await combatRuntime.confirmMovement(tokenId, {
                from: { x: startX, y: startY },
                to: { x: finalX, y: finalY },
                cost,
                isExceptional,
                itemsOverride: scenario.items,
            });
            if (!confirmed) return false;
        } else {
            const nextItems = scenario.items.map(item => (
                item.id === tokenId ? { ...item, x: finalX, y: finalY } : item
            ));
            setActiveScenario(prev => prev ? { ...prev, items: nextItems } : prev);
            safePersistItems(scenario.id, nextItems, scenario.items, [tokenId]);
        }

        setPendingTurnState(null);
        setMobileMoveHoverCellKey(null);
        triggerToast("Movimiento confirmado", isExceptional ? "Desplazamiento excepcional registrado" : `${cost} casillas descontadas`, 'success');
        return true;
    };

    const handleTokenMouseDown = (e, token) => {
        const { x: curX, y: curY } = getEventCoords(e);
        const isTouch = e.type.startsWith('touch');
        const interactionTime = Date.now();

        // Even an ignored compatibility mouse event still belongs to the token.
        // Letting it bubble would cancel the target in the Canvas background
        // handler just after the touch had opened the weapon selector.
        e.stopPropagation();
        if (
            !isTouch &&
            lastTouchTokenInteractionRef.current.id === token.id &&
            interactionTime - lastTouchTokenInteractionRef.current.time < 500
        ) {
            if (e.cancelable) e.preventDefault();
            return;
        }

        if (isTouch) {
            lastTouchTokenInteractionRef.current = { id: token.id, time: interactionTime };
        }

        const isScenePickup = Boolean(isScenePickupItem?.(token));

        if (isBoardDieItem(token) && ACTIVE_BOARD_DIE_ROLL_IDS.has(token.id)) {
            return;
        }

        if (isCardItem(token) && cardStackQuickActionBlockUntilRef.current > Date.now()) {
            e.nativeEvent?.stopImmediatePropagation?.();
            return;
        }

        boardCardHandTransferRef.current = null;
        clearBoardHandHoverSuppression();

        // --- PREVISUALIZACIÓN DE CARTA CON BOTÓN CENTRAL ---
        if (!isTouch && e.button === 1) {
            if (isBoardMode && isCardItem(token)) {
                e.preventDefault();
                openBoardCardPreview(token);
                return;
            }
        }

        // --- LÓGICA DE TARGETING (ATAQUE) ---
        // Mantenemos la lógica activa tanto en fase 'targeting' como 'weapon_selection' para evitar clicks accidentales al fondo
        if (targetingState && (targetingState.phase === 'targeting' || targetingState.phase === 'weapon_selection')) {
            if (token.id === targetingState.attackerId) {
                triggerToast("Objetivo no válido", "No puedes atacarte a ti mismo", 'warning');
                setTargetingState(null);
                setFocusedTargetId(null);
                return;
            }

            // Si ya estamos en weapon_selection y pinchamos en OTRA ficha, permitimos cambiar el objetivo
            if (token.id !== focusedTargetId) {
                setFocusedTargetId(token.id);
                setTargetingState(prev => ({ ...prev, phase: 'weapon_selection', targetId: token.id }));
                triggerToast("Objetivo Fijado", "Elige un arma para realizar el ataque", 'success');
            }

            // Siempre retornamos aquí para evitar que el evento active la selección normal o el drag del token
            return;
        }

        if (targetingState?.phase === 'sweep_selection') {
            return;
        }

        // Si click izquierdo o touch, seleccionamos y preparamos arrastre
        if (isTouch || e.button === 0) {
            // Restricción de Jugador: No permitir interactuar con tokens ajenos
            const isOwner = !isPlayerView ||
                (isCardItem(token) && isBoardMode && (
                    (isCardItem(token) && Boolean(token.stackKey)) ||
                    !token.ownerName ||
                    token.ownerName === playerName ||
                    token.ownerId === currentUserId ||
                    token.handSeatId === playerName ||
                    token.handSeatName === playerName
                )) ||
                (isBoardMarkerItem(token) && isBoardMode) ||
                (isBoardDieItem(token) && isBoardMode) ||
                (isCardContainerItem(token) && isBoardMode) ||
                isScenePickup ||
                canControlToken(token, isPlayerView, playerName) ||
                (Array.isArray(token.controlledBy) ? token.controlledBy.includes(playerName) : token.controlledBy === playerName) ||
                token.ownerName === playerName;
            if (!isOwner) return;

            if (isBoardMode && isCombatTokenItem(token)) {
                setActiveBoardHandTokenId(token.id);
            }
            if (isBoardMode && isCardItem(token) && isTouch) {
                startBoardCardLongPressPreview(token, e, { cancelBoardDrag: true });
            }

            const currentScenario = activeScenarioRef.current || activeScenario;
            const isCombatActive = isCanvasCombatRoundActive(currentScenario);

            // Restricción de Turno: Si tienes un turno pendiente con otro token, debes terminarlo primero
            if (!isScenePickup && !isBoardMode && isPlayerView && isCombatActive && pendingTurnState && pendingTurnState.tokenId !== token.id) {
                const totalPendingCost = (pendingTurnState.moveCost || 0) + (pendingTurnState.actionCost || 0);
                if (totalPendingCost > 0) {
                    triggerToast("Turno en progreso", "Termina las acciones de tu otro token antes de cambiar", 'warning');
                    return;
                } else {
                    // El jugador canceló el movimiento regresando la ficha a su origen y no hizo acciones.
                    // Limpiamos el estado pendiente fantasma y permitimos seleccionar al otro token.
                    setPendingTurnState(null);
                }
            }

            // RESTRICCIÓN DE MODO COMBATE: Solo mover si es tu turno
            if (!isBoardMode && isCombatActive && activeLayer === 'TABLETOP' && isCombatTokenItem(token)) {
                const currentItems = currentScenario?.items || [];

                if (!canCombatTokenActNow(token, currentItems, currentScenario)) {
                    // No es tu turno, pero el Master puede mover cualquier cosa
                    if (isPlayerView) {
                        const isCanvasCombat = currentScenario?.canvasCombat?.status === 'active';
                        const toastMsg = isCanvasCombat
                            ? "Debes esperar al bloque de iniciativa de tu personaje"
                            : "Debes esperar a que tu velocidad sea la más baja";
                        triggerToast("No es tu turno", toastMsg, 'warning');
                        return;
                    }
                }
            }

            // Si estamos redimensionando, no iniciar arrastre
            if (resizingTokenId) return;

            const isMultiSelectModifier = Boolean(e.shiftKey || e.ctrlKey || e.metaKey);
            let newSelection = [...selectedTokenIds];
            const isForcedMove = !isBoardMode && !isPlayerView && combatRuntime?.forcedMovement?.isActive(token.id);

            // Si el token NO está ya seleccionado, lo añadimos (si Shift/Ctrl) o lo seleccionamos en exclusiva
            if (isForcedMove) {
                newSelection = [token.id];
                if (selectedTokenIds.length !== 1 || selectedTokenIds[0] !== token.id) setSelectedTokenIds(newSelection);
            } else if (!selectedTokenIds.includes(token.id)) {
                if (isMultiSelectModifier) {
                    newSelection.push(token.id);
                } else {
                    newSelection = [token.id];
                }
                setSelectedTokenIds(newSelection);
            }
            // Si YA está seleccionado y pulsamos modificador (Shift/Ctrl/Cmd), lo deseleccionamos
            else if (isMultiSelectModifier) {
                newSelection = newSelection.filter(id => id !== token.id);
                setSelectedTokenIds(newSelection);
                return; // No iniciamos drag si estamos deseleccionando
            }

            if (!isForcedMove && isCombatActive && activeLayer === 'TABLETOP' && currentScenario) {
                const hasProneTokenInSelection = currentScenario.items.some(item =>
                    newSelection.includes(item.id) && blocksMovementWhileProne(item)
                );
                if (hasProneTokenInSelection) {
                    const selectedProneToken = currentScenario.items.find(item =>
                        newSelection.includes(item.id) && blocksMovementWhileProne(item)
                    );
                    const proneStatusMeta = getTokenProneStatusMeta(selectedProneToken);
                    // Selection exposes the master's forced-movement action;
                    // it does not attempt an ordinary move or lift the token.
                    if (isPlayerView || !combatRuntime?.forcedMovement?.canBegin(selectedProneToken)) {
                        triggerToast(
                            proneStatusMeta?.label || "Derribado",
                            `No puedes desplazar una ficha con el estado ${proneStatusMeta?.label?.toLowerCase() || 'derribado'} mientras el combate está activo`,
                            'warning'
                        );
                    }
                    return;
                }
            }

            if (
                isTouch &&
                isBoardMode &&
                isMobileTacticalMoveToken(token) &&
                canUseBoardMobileTacticalMove(token)
            ) {
                setDraggedTokenId(null);
                setRotatingTokenId(null);
                setResizingTokenId(null);
                setTokenOriginalPos({});
                setDragVisualOrigin({});
                setCombatOccupancyFeedback(null);
                return;
            }

            if (
                isTouch &&
                isMobile &&
                !isBoardMode &&
                (isPlayerView || currentScenario?.rulesSystem !== 'campaign') &&
                !isForcedMove &&
                isCombatActive &&
                activeLayer === 'TABLETOP' &&
                isMobileTacticalMoveToken(token)
            ) {
                setDraggedTokenId(null);
                setRotatingTokenId(null);
                setResizingTokenId(null);
                setTokenOriginalPos({});
                setDragVisualOrigin({});
                setCombatOccupancyFeedback(null);

                if (!shouldUseMobileTacticalMove(token, currentScenario?.items || [])) {
                    triggerToast("Movimiento no disponible", "Este token no puede desplazarse ahora", 'warning');
                }
                return;
            }

            setDraggedTokenId(token.id);
            const touchId = (isTouch && e.touches && e.touches[0]) ? e.touches[0].identifier : null;
            setTokenDragStart({ x: curX, y: curY, identifier: touchId, startTime: Date.now() });

            const pendingForToken = (
                isPlayerView &&
                isUsablePendingTurnState(pendingTurnStateRef.current) &&
                pendingTurnStateRef.current.tokenId === token.id
            ) ? pendingTurnStateRef.current : null;

            // Guardar posiciones originales de TODOS los seleccionados
            const originals = {};
            const visualOrigins = {};
            if (currentScenario) {
                const selectedContainerIds = new globalThis.Set(
                    currentScenario.items
                        .filter(item => newSelection.includes(item.id) && isCardContainerItem(item))
                        .map(item => item.id)
                );
                const selectedContainers = currentScenario.items
                    .filter(item => selectedContainerIds.has(item.id) && isCardContainerItem(item));
                currentScenario.items.forEach(i => {
                    const movesWithSelectedContainer = isCardItem(i) && selectedContainerIds.has(i.containerId);
                    const markerMovesWithSelectedContainer = isBoardMarkerItem(i) && selectedContainers.some(container => (
                        i.zone === 'board' &&
                        isPointInsideExpandedItem(getCardCenter(i), container, 0)
                    ));
                    if (newSelection.includes(i.id) || movesWithSelectedContainer || markerMovesWithSelectedContainer) {
                        if (pendingForToken && i.id === token.id) {
                            const startPosition = {
                                x: pendingForToken.startX ?? pendingForToken.x ?? i.x,
                                y: pendingForToken.startY ?? pendingForToken.y ?? i.y
                            };
                            originals[i.id] = {
                                x: pendingForToken.x ?? i.x,
                                y: pendingForToken.y ?? i.y,
                                turnStartX: startPosition.x,
                                turnStartY: startPosition.y
                            };
                            visualOrigins[i.id] = getCombatRenderPlacementAtPosition(
                                i,
                                startPosition,
                                currentScenario.items,
                                gridConfig
                            );
                        } else {
                            originals[i.id] = i.type === 'wall' ? getItemInteractionSnapshot(i) : { x: i.x, y: i.y };
                            visualOrigins[i.id] = getCombatRenderPlacementAtPosition(
                                i,
                                { x: i.x, y: i.y },
                                currentScenario.items,
                                gridConfig
                            );
                        }
                    }
                });
            }
            setTokenOriginalPos(originals);
            setDragVisualOrigin(visualOrigins);
            setCombatOccupancyFeedback(null);
        }
    };

    const handleRotationMouseDown = (e, token) => {
        const isTouch = e.type.startsWith('touch');
        e.stopPropagation();
        if (isTouch || e.button === 0) {
            setRotatingTokenId(token.id);
            // Para rotación, forzamos selección única del token rotado para evitar confusiones visuales
            setSelectedTokenIds([token.id]);
            setTokenOriginalPos({
                [token.id]: getItemInteractionSnapshot(token)
            });
        }
    };

    const linkCharacter = (tokenId, charData) => {
        const token = activeScenario.items.find(i => i.id === tokenId);
        if (!token || !charData) return;

        // Perform synchronization
        const syncedToken = syncModeTokenWithSheet(token, charData, {
            armas,
            armaduras,
            habilidades,
            accesorios,
        });

        // Add owner to controlledBy if not present
        let newControlledBy = [...(token.controlledBy || [])];
        if (charData.owner && !newControlledBy.includes(charData.owner)) {
            newControlledBy.push(charData.owner);
        }

        const finalToken = {
            ...syncedToken,
            linkedCharacterId: charData.id,
            controlledBy: newControlledBy,
            isCircular: syncedToken.campaignMapAppearance?.characterId === charData.id && syncedToken.profileType === 'campaignCharacter'
                ? syncedToken.isCircular : true,
        };
        if (finalToken.campaignMapAppearance?.characterId !== charData.id) delete finalToken.campaignMapAppearance;

        const updatedItems = activeScenario.items.map(i => i.id === tokenId ? finalToken : i);
        setActiveScenario(prev => ({ ...prev, items: updatedItems }));
        safePersistItems(activeScenario.id, updatedItems, activeScenario.items);
        triggerToast(
            "Vínculo establecido",
            `Token vinculado a ${charData.name}`,
            'success'
        );
    };

    const unlinkCharacter = (tokenId) => {
        const token = activeScenario.items.find(i => i.id === tokenId);
        if (!token) return;

        const finalToken = {
            ...token,
            linkedCharacterId: null
        };
        delete finalToken.campaignMapAppearance;

        const updatedItems = activeScenario.items.map(i => i.id === tokenId ? finalToken : i);
        setActiveScenario(prev => ({ ...prev, items: updatedItems }));
        safePersistItems(activeScenario.id, updatedItems, activeScenario.items);
        triggerToast(
            "Vínculo eliminado",
            "El token ya no está vinculado a una ficha",
            'info'
        );
    };

    const deleteItem = async (itemId) => {
        const now = Date.now();
        if (now - lastActionTimeRef.current < 300) return;
        lastActionTimeRef.current = now;

        if (!activeScenario) return;

        const itemToDelete = (activeScenario.items || []).find(i => i.id === itemId);
        if (isBoardMode && isPlayerView && itemToDelete?.hideStackContentsForPlayers) return;
        if (isPlayerView && itemToDelete?.areaEffect?.type === 'smoke') {
            triggerToast('Zona persistente', 'Solo el master puede retirar una zona de humo.', 'warning');
            return;
        }
        const idsToDelete = new globalThis.Set([
            itemId,
            ...(isCardItem(itemToDelete) ? getCardStackIds(itemToDelete) : [])
        ]);
        const updatedItems = (activeScenario.items || [])
            .filter(i => !idsToDelete.has(i.id))
            .map(i => {
                if (isCardContainerItem(itemToDelete) && isCardItem(i) && i.containerId === itemToDelete.id) {
                    return {
                        ...i,
                        containerId: null,
                        containerOrder: null,
                        x: i.x,
                        y: i.y,
                        rotation: i.rotation || 0,
                    };
                }

                return Array.isArray(i.stackIds)
                    ? { ...i, stackIds: i.stackIds.filter(id => !idsToDelete.has(id)) }
                    : i;
            });

        setActiveScenario(prev => ({
            ...prev,
            items: updatedItems
        }));
        setSelectedTokenIds(prev => prev.filter(id => !idsToDelete.has(id)));
        safePersistItems(activeScenario.id, updatedItems, activeScenario.items);
        triggerToast("Elemento Eliminado", "El cambio se ha sincronizado", 'info');
    };

    const rotateItem = (itemId, angle) => {
        const now = Date.now();
        if (now - lastActionTimeRef.current < 300) return;
        lastActionTimeRef.current = now;

        const item = activeScenarioRef.current?.items?.find(candidate => candidate.id === itemId);
        if (!item) return;
        updateItem(itemId, { rotation: (item.rotation || 0) + angle }, true);
    };

    const toggleWallType = (wallId) => {
        const now = Date.now();
        if (now - lastActionTimeRef.current < 300) return;
        lastActionTimeRef.current = now;

        const wall = activeScenarioRef.current?.items?.find(item => item.id === wallId);
        if (!wall) return;

        let nextType = 'door';
        if (wall.wallType === 'door') nextType = 'window';
        else if (wall.wallType === 'window') nextType = 'solid';

        updateItem(wallId, { wallType: nextType, isOpen: false, isSecret: false });
    };

    const toggleDoorOpen = (doorId) => {
        const now = Date.now();
        if (now - lastActionTimeRef.current < 300) return;
        lastActionTimeRef.current = now;

        setActiveScenario(prev => {
            const newItems = prev.items.map(i => {
                if (i.id === doorId) {
                    return { ...i, isOpen: !i.isOpen };
                }
                return i;
            });

            // Actualizar Firebase (Sincronizamos la puerta, pero limpiamos posiciones provisionales de tokens)
            const firebaseItems = newItems.map(item => {
                if (isPlayerView && pendingTurnStateRef.current && item.id === pendingTurnStateRef.current.tokenId) {
                    return {
                        ...item,
                        x: pendingTurnStateRef.current.startX,
                        y: pendingTurnStateRef.current.startY
                    };
                }
                return item;
            });

            safePersistItems(prev.id, firebaseItems, prev.items);

            return { ...prev, items: newItems };
        });
    };

    const toggleSecretWall = (wallId) => {
        const now = Date.now();
        if (now - lastActionTimeRef.current < 300) return;
        lastActionTimeRef.current = now;

        const wall = activeScenarioRef.current?.items?.find(item => item.id === wallId);
        if (!wall) return;
        updateItem(wallId, { isSecret: !wall.isSecret });
    };

    const addLightToCanvas = async (color = '#fff1ae') => {
        if (!activeScenario) return;

        const containerRect = containerRef.current?.getBoundingClientRect();
        const spawnX = WORLD_SIZE / 2 - 25;
        const spawnY = WORLD_SIZE / 2 - 25;

        const newLight = {
            id: crypto.randomUUID(),
            type: 'light',
            name: 'Foco de Luz',
            x: spawnX,
            y: spawnY,
            width: 50,
            height: 50,
            radius: 200, // Área de iluminación
            color: color,
            intensity: 0.8,
            rotation: 0,
            snapToGrid: false, // Por defecto libre para luces
            status: []
        };

        const updatedItems = [...(activeScenario.items || []), newLight];

        setActiveScenario(prev => ({ ...prev, items: updatedItems }));

        safePersistItems(activeScenario.id, updatedItems, activeScenario.items);
    };

    const addAreaToCanvas = async (shape = 'rect') => {
        if (!activeScenario || isPlayerView) return;

        const spawnX = WORLD_SIZE / 2;
        const spawnY = WORLD_SIZE / 2;
        const side = gridConfig.cellWidth * 2 || 100;
        const isHazard = shape === 'hazard';
        const height = !isBoardMode && isHazard ? (gridConfig.cellHeight * 2 || side) : side;
        const terrainDefinition = getTerrainAreaDefinition(shape);
        const isStairs = shape === 'stairs';

        const newArea = terrainDefinition ? createAreaSceneItem({
            placement: {
                valid: true,
                shape: 'rect',
                x: spawnX - side / 2,
                y: spawnY - side / 2,
                width: side,
                height: side,
            },
            ...terrainDefinition,
            controlledBy: ['master'],
            metadata: { createdByRole: 'master', deletableBy: ['master'] },
        }) : {
            id: crypto.randomUUID(),
            type: 'geometry',
            shapeType: shape, // 'rect' | 'circle' | 'hazard' | 'stairs'
            geometryKind: shape,
            name: isHazard ? 'Terreno Peligroso' : isStairs ? 'Escalera' : shape === 'rect' ? 'Zona Rectangular' : 'Zona Circular',
            x: spawnX - side / 2,
            y: spawnY - height / 2,
            width: isStairs ? side * 2 : side,
            height,
            backgroundColor: isHazard ? '#ef4444' : isStairs ? '#c8aa6e' : shape === 'rect' ? '#22c55e' : '#60a5fa',
            opacity: isHazard ? 0.1 : 0.3,
            rotation: 0,
            snapToGrid: true,
            controlledBy: ['master'],
            isCircular: shape === 'circle'
        };

        const updatedItems = [...(activeScenario.items || []), newArea];
        setActiveScenario(prev => ({ ...prev, items: updatedItems }));
        setSelectedTokenIds([newArea.id]);

        safePersistItems(activeScenario.id, updatedItems, activeScenario.items);
    };

    return {
        addTreeToCanvas,
        addTokenToCanvas,
        consumeMobileMoveTemplateEvent,
        shouldUseMobileTacticalMove,
        canUseBoardMobileTacticalMove,
        getBoardMobileTacticalMoveOptions,
        getCanvasMobileTacticalMoveOptions,
        handleMobileTacticalMoveCell,
        handleBoardMobileTacticalMoveCell,
        handleCancelMobileTacticalMove,
        handleConfirmMobileTacticalMove,
        handleTokenMouseDown,
        handleRotationMouseDown,
        linkCharacter,
        unlinkCharacter,
        deleteItem,
        rotateItem,
        toggleWallType,
        toggleDoorOpen,
        toggleSecretWall,
        addLightToCanvas,
        addAreaToCanvas,
    };
};
