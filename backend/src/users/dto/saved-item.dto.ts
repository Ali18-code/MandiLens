import { IsEnum, IsObject, IsString, MaxLength, MinLength } from 'class-validator';
import { SavedItemKind } from '../entities/user-saved-item.entity';

export class CreateSavedItemDto {
  @IsEnum(SavedItemKind)
  kind!: SavedItemKind;

  @IsString()
  @MinLength(2)
  @MaxLength(180)
  label!: string;

  @IsObject()
  payload!: Record<string, unknown>;
}
