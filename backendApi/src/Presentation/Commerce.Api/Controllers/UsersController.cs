using Commerce.Application.Common;
using Commerce.Application.Common.Exceptions;
using Commerce.Application.DTOs.Auth;
using Commerce.Application.Interfaces;
using Commerce.Domain.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Commerce.Api.Controllers;

[Authorize(Roles = "Admin")]
[Route("api/[controller]")]
public class UsersController : BaseApiController
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly IPasswordHasher _passwordHasher;

    public UsersController(IUnitOfWork unitOfWork, IPasswordHasher passwordHasher)
    {
        _unitOfWork = unitOfWork;
        _passwordHasher = passwordHasher;
    }

    [HttpGet]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<UserDto>>>> GetAll()
    {
        var users = await _unitOfWork.Users.GetAllAsync();
        var dtos = users.Select(u => new UserDto
        {
            Id = u.Id,
            FullName = u.FullName,
            Email = u.Email,
            Role = u.Role
        }).ToList();

        return Ok(ApiResponse<IReadOnlyList<UserDto>>.SuccessResponse(dtos));
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ApiResponse<UserDto>>> GetById(int id)
    {
        var user = await _unitOfWork.Users.GetByIdAsync(id) ?? throw new NotFoundException(nameof(User), id);
        var dto = new UserDto { Id = user.Id, FullName = user.FullName, Email = user.Email, Role = user.Role };
        return Ok(ApiResponse<UserDto>.SuccessResponse(dto));
    }

    [HttpPost]
    public async Task<ActionResult<ApiResponse<UserDto>>> Create(AdminCreateUserDto dto)
    {
        var exists = await _unitOfWork.Users.ExistsAsync(u => u.Email == dto.Email.ToLowerInvariant());
        if (exists)
            throw new BadRequestException("A user with this email already exists.");

        var user = new User
        {
            FullName = dto.FullName,
            Email = dto.Email.ToLowerInvariant(),
            PasswordHash = _passwordHasher.Hash(dto.Password),
            Role = dto.Role
        };

        await _unitOfWork.Users.AddAsync(user);
        await _unitOfWork.SaveChangesAsync();

        var saved = await _unitOfWork.Users.GetByIdAsync(user.Id) ?? user;
        var result = new UserDto { Id = saved.Id, FullName = saved.FullName, Email = saved.Email, Role = saved.Role };
        return CreatedAtAction(nameof(GetById), new { id = result.Id }, ApiResponse<UserDto>.SuccessResponse(result, "User created."));
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<ApiResponse<UserDto>>> Update(int id, AdminUpdateUserDto dto)
    {
        var user = await _unitOfWork.Users.GetByIdAsync(id) ?? throw new NotFoundException(nameof(User), id);

        // check email uniqueness if changed
        if (!string.Equals(user.Email, dto.Email, StringComparison.OrdinalIgnoreCase))
        {
            var exists = await _unitOfWork.Users.ExistsAsync(u => u.Email == dto.Email.ToLowerInvariant() && u.Id != id);
            if (exists)
                throw new BadRequestException("A user with this email already exists.");
        }

        user.FullName = dto.FullName;
        user.Email = dto.Email.ToLowerInvariant();
        user.Role = dto.Role;
        if (!string.IsNullOrWhiteSpace(dto.Password))
            user.PasswordHash = _passwordHasher.Hash(dto.Password);

        _unitOfWork.Users.Update(user);
        await _unitOfWork.SaveChangesAsync();

        var saved = await _unitOfWork.Users.GetByIdAsync(user.Id) ?? user;
        var result = new UserDto { Id = saved.Id, FullName = saved.FullName, Email = saved.Email, Role = saved.Role };
        return Ok(ApiResponse<UserDto>.SuccessResponse(result, "User updated."));
    }

    [HttpDelete("{id:int}")]
    public async Task<ActionResult<ApiResponse<object>>> Delete(int id)
    {
        var user = await _unitOfWork.Users.GetByIdAsync(id) ?? throw new NotFoundException(nameof(User), id);
        _unitOfWork.Users.Remove(user);
        await _unitOfWork.SaveChangesAsync();
        return Ok(ApiResponse<object>.SuccessResponse(new { }, "User deleted."));
    }
}
