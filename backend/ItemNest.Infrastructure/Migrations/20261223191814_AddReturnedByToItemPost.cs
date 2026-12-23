using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ItemNest.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddReturnedByToItemPost : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "ReturnedByUserId",
                table: "ItemPosts",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_ItemPosts_ReturnedByUserId",
                table: "ItemPosts",
                column: "ReturnedByUserId");

            migrationBuilder.AddForeignKey(
                name: "FK_ItemPosts_AspNetUsers_ReturnedByUserId",
                table: "ItemPosts",
                column: "ReturnedByUserId",
                principalTable: "AspNetUsers",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_ItemPosts_AspNetUsers_ReturnedByUserId",
                table: "ItemPosts");

            migrationBuilder.DropIndex(
                name: "IX_ItemPosts_ReturnedByUserId",
                table: "ItemPosts");

            migrationBuilder.DropColumn(
                name: "ReturnedByUserId",
                table: "ItemPosts");
        }
    }
}
