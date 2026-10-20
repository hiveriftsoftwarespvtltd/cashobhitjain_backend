import {
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { LoginDto } from './dto/login.dto.js';

export interface AuthResponse {
  token: string;
  admin: {
    email: string;
    name: string;
    role: string;
  };
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
  ) {}

  async login(loginDto: LoginDto): Promise<AuthResponse> {
    const configuredEmail = this.configService
      .get<string>('admin.email', 'office@cashobhitjain.com')
      .toLowerCase()
      .trim();
    const configuredPassword = this.configService.get<string>(
      'admin.password',
      '123456',
    );

    const inputEmail = loginDto.email.toLowerCase().trim();
    const inputPassword = loginDto.password;

    if (inputEmail !== configuredEmail || inputPassword !== configuredPassword) {
      this.logger.warn(`Failed admin login attempt for email: ${loginDto.email}`);
      throw new UnauthorizedException(
        'Invalid email or password. Please verify your admin credentials.',
      );
    }

    const payload = {
      sub: configuredEmail,
      email: configuredEmail,
      role: 'admin',
    };

    const token = await this.jwtService.signAsync(payload);

    this.logger.log(`Admin logged in successfully: ${configuredEmail}`);

    return {
      token,
      admin: {
        email: configuredEmail,
        name: 'CA Shobhit Jain & Associates Admin',
        role: 'admin',
      },
    };
  }
}
