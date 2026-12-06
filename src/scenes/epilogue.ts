import { mountEpilogue, type EpilogueHandle } from '../components/Epilogue/Epilogue';

export type { EpilogueHandle };

export function initEpilogue(mainContainer: HTMLElement): EpilogueHandle {
  return mountEpilogue(mainContainer);
}
