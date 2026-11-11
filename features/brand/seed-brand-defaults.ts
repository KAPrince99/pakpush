import {
  getBrandBackgroundPreset,
  getBrandModelId,
  getBrandOnModelBackgroundSceneId,
} from "@/features/brand/brand-defaults-cache";
import { useFlatLayStore } from "@/features/flat-lay/store/flat-lay-store";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";
import {
  DEFAULT_FLAT_LAY_BACKGROUND_PRESET,
  DEFAULT_ON_MODEL_BACKGROUND_PRESET,
} from "@/features/studio-shell/generation-options";

/** Apply cached Brand defaults only when a studio session is still untouched. */
export function seedBrandDefaultsIntoOpenStudios() {
  const background = getBrandBackgroundPreset();
  const onModelSceneId = getBrandOnModelBackgroundSceneId();
  const modelId = getBrandModelId();

  const flatLay = useFlatLayStore.getState();
  if (
    background &&
    !flatLay.backgroundChosen &&
    flatLay.backgroundPreset === DEFAULT_FLAT_LAY_BACKGROUND_PRESET
  ) {
    useFlatLayStore.setState({
      backgroundPreset: background,
      backgroundChosen: true,
    });
  }

  const onModel = useOnModelStore.getState();
  if (!onModel.backgroundChosen) {
    if (onModelSceneId && !onModel.backgroundSceneId) {
      useOnModelStore.setState({
        backgroundSceneId: onModelSceneId,
        backgroundChosen: true,
      });
    } else if (
      !onModelSceneId &&
      background &&
      !onModel.backgroundSceneId &&
      onModel.backgroundPreset === DEFAULT_ON_MODEL_BACKGROUND_PRESET
    ) {
      useOnModelStore.setState({
        backgroundPreset: background,
        backgroundSceneId: null,
        backgroundChosen: true,
      });
    }
  }
  if (modelId && !onModel.selectedModelId && !onModel.uploadedModel) {
    useOnModelStore.setState({ selectedModelId: modelId });
  }

  const imageReference = useImageReferenceStore.getState();
  if (
    modelId &&
    !imageReference.selectedModelId &&
    !imageReference.uploadedModel
  ) {
    useImageReferenceStore.setState({ selectedModelId: modelId });
  }
}
