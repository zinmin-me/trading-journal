import { IsIn, IsNumberString, IsOptional, IsString, IsUUID, Length, MaxLength, MinLength } from 'class-validator';
export class UpdateProfileDto {
  @IsString() @MaxLength(100) display_name: string;
  @IsString() @MaxLength(100) timezone: string;
  @Length(3, 3) default_currency: string;
  @IsOptional() @IsUUID() default_account_id?: string | null;
  @IsOptional() @IsNumberString() default_risk_percent?: string | null;
  @IsOptional() @IsString() @MaxLength(80) default_session?: string | null;
  @IsIn(['dark', 'light', 'system']) appearance: 'dark' | 'light' | 'system';
}
export class ChangePasswordDto { @IsString() currentPassword:string; @IsString() @MinLength(10) @MaxLength(128) newPassword:string; }
